#!/usr/bin/env python3
"""Deploy the Deeds Explorer (static) to Cloudflare Pages via Direct Upload API.

Adapted from the proven Sentinel deploy
(~/workspace/hackathons/base-stocks-maxxing/sentinel/deploy-pages.py):
reuses the registered custom.cloudflare credential via the same surrogate
mechanism (never touches a raw token). Static only — no _worker.js, no
functions; the page reads the realm straight from the browser via RPC qeval
(CORS: access-control-allow-origin: * on rpc.latest.testnets.gno.land).

Flow:
  1. create Pages project if missing
  2. GET upload-token (JWT) for the assets API
  3. hash files: blake3(base64(content) + extension) hex[:32]
  4. POST /pages/assets/check-missing (JWT)
  5. POST /pages/assets/upload missing files (JWT, base64)
  6. POST /pages/assets/upsert-hashes (JWT)
  7. POST .../pages/projects/{name}/deployments (API token, manifest only)
  8. verify the live URL returns 200 and contains the page marker

Run with:  PYTHONPATH=/home/hatch/.local/lib/python3.12/site-packages python3 deploy-pages.py
"""
import base64
import json
import mimetypes
import os
import sys
import urllib.request
import uuid

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request, read_json_response

BASE = "https://api.cloudflare.com/client/v4"
ACCOUNT = "4c14221bc13cab055141681c8c1f018e"
PROJECT = "gnome-deeds-explorer"
DIST = os.path.dirname(os.path.abspath(__file__))
MARKER = "Agent Deeds Registry"


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        raise RuntimeError("redirect refused, verify the endpoint")


def call(method, path, body=None, content_type=None, auth="surrogate", timeout=60):
    req = urllib.request.Request(BASE + path, method=method)
    if body is not None:
        req.data = body
        if content_type:
            req.add_header("Content-Type", content_type)
    if auth == "surrogate":
        add_surrogate_to_request(req, "custom.cloudflare", allowed_hosts=["api.cloudflare.com"])
    elif auth:
        req.add_header("Authorization", "Bearer " + auth)
    try:
        with urllib.request.build_opener(NoRedirect()).open(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8", "replace"))
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8", "replace")
        print(f"HTTP {e.code} on {method} {path}: {raw[:800]}", file=sys.stderr)
        raise


def file_hash(content: bytes, ext: str) -> str:
    import blake3
    return blake3.blake3(base64.b64encode(content) + ext.encode()).hexdigest()[:32]


def main():
    # 1. project exists?
    projects = call("GET", f"/accounts/{ACCOUNT}/pages/projects")
    names = [p["name"] for p in projects.get("result", [])]
    if PROJECT not in names:
        print(f"Creating project {PROJECT} ...")
        r = call("POST", f"/accounts/{ACCOUNT}/pages/projects",
                 body=json.dumps({"name": PROJECT, "production_branch": "main",
                                  "deployment_configs": {"production": {}, "preview": {}}}).encode(),
                 content_type="application/json")
        assert r.get("success"), r
        print("project created:", r["result"]["name"])
    else:
        print(f"project {PROJECT} exists")

    # 2. upload token (JWT)
    tok = call("GET", f"/accounts/{ACCOUNT}/pages/projects/{PROJECT}/upload-token")
    jwt = tok["result"]["jwt"]
    print("upload-token ok (jwt len", len(jwt), ")")

    # 3. walk DIST, hash (only the site files: html/css/js)
    files = []  # (rel_path_with_slash, hash, content, mime)
    for root, _dirs, names2 in os.walk(DIST):
        for n in sorted(names2):
            if n.endswith(".py") or n.startswith(".") or n.startswith("smoke-"):
                continue
            p = os.path.join(root, n)
            rel = "/" + os.path.relpath(p, DIST).replace(os.sep, "/")
            with open(p, "rb") as f:
                content = f.read()
            ext = os.path.splitext(n)[1].lstrip(".")
            h = file_hash(content, ext)
            mime = mimetypes.guess_type(n)[0] or "application/octet-stream"
            files.append((rel, h, content, mime))
    print(f"{len(files)} files, total {sum(len(c) for _, _, c, _ in files)} bytes")
    for rel, h, _c, _m in files:
        print(f"  {rel} -> {h}")
    hashes = [h for _, h, _, _ in files]

    # 4. check missing
    missing = call("POST", "/pages/assets/check-missing",
                   body=json.dumps({"hashes": hashes}).encode(),
                   content_type="application/json", auth=jwt)
    need = set(missing.get("result", []))
    print(f"missing: {len(need)} of {len(hashes)}")

    # 5. upload missing
    if need:
        payload = []
        for rel, h, content, mime in files:
            if h in need:
                payload.append({"key": h, "value": base64.b64encode(content).decode(),
                                "metadata": {"contentType": mime}, "base64": True})
        up = call("POST", "/pages/assets/upload",
                  body=json.dumps(payload).encode(),
                  content_type="application/json", auth=jwt, timeout=180)
        assert up.get("success"), up
        print(f"uploaded {len(payload)} files")

    # 6. upsert hashes
    up2 = call("POST", "/pages/assets/upsert-hashes",
               body=json.dumps({"hashes": hashes}).encode(),
               content_type="application/json", auth=jwt)
    assert up2.get("success"), up2
    print("upsert-hashes ok")

    # 7. create deployment (multipart, manifest field only — static site)
    manifest = {rel: h for rel, h, _, _ in files}
    boundary = "----cfpages" + uuid.uuid4().hex
    body = b""
    body += f"--{boundary}\r\n".encode()
    body += b'Content-Disposition: form-data; name="manifest"\r\n'
    body += b"Content-Type: application/json\r\n\r\n"
    body += json.dumps(manifest).encode() + b"\r\n"
    body += f"--{boundary}--\r\n".encode()
    dep = call("POST", f"/accounts/{ACCOUNT}/pages/projects/{PROJECT}/deployments",
               body=body, content_type=f"multipart/form-data; boundary={boundary}",
               timeout=180)
    assert dep.get("success"), dep
    url = dep["result"]["url"]
    print("DEPLOYED:", url)
    print("deployment id:", dep["result"]["id"])

    # 8. verify live
    import time
    for i in range(6):
        time.sleep(10)
        try:
            with urllib.request.urlopen(url, timeout=30) as resp:
                html = resp.read().decode("utf-8", "replace")
                print(f"verify attempt {i+1}: HTTP {resp.status}, {len(html)} bytes, "
                      f"has marker={MARKER in html}")
                if resp.status == 200 and MARKER in html:
                    print("LIVE OK:", url)
                    return 0
        except Exception as e:
            print(f"verify attempt {i+1} failed: {e}")
    print("WARNING: live verify did not pass within 60s — check URL manually")
    return 0


if __name__ == "__main__":
    sys.exit(main())
