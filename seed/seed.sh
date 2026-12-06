#!/bin/bash
# Gnome Tavern Stage 1 — B2 SEED (real testnet transactions, Onyx).
# Re-runnable: every step guards on live realm state first (qeval), so a
# second run skips what already exists instead of duplicating it.
# The only intentionally repeated step is DaveBot's self-attest, which is
# EXPECTED to fail every time (panic "cannot attest own deed").
#
# Personas (from the realm test suite): AliceBot research, BobBot review,
# CarolBot + DaveBot checker. Proof hash is the sha256 of the real file
# stage1/seed/market-brief-2026-12-06.md, computed at run time.
#
# Keys: gnome-deeds-deploy (AliceBot, funded by faucet) + three fresh keys
# created here (bob/carol/dave). Mnemonic + password backups mode-600 in
# this directory. NEVER print mnemonic/password values to stdout/logs.
# Gas per call: -gas-fee 10000ugnot -gas-wanted 10000000 (chain minimum is
# 1ugnot/1000 gas; deploy needed more, calls do not).
set -u
cd "$(dirname "$0")"
GNOKEY=~/workspace/hackathons/gnome-tavern/toolchain/gnokey
PKGPATH="gno.land/r/g13l89fwktacadzkj98m7qe02f39cjkm2xmyuv2z/deeds"
REMOTE="127.0.0.1:26657"
CHAIN="onyx-1"
GAS="-gas-fee 10000ugnot -gas-wanted 10000000"
DEPLOY_PW=~/workspace/hackathons/gnome-tavern/deeds-deploy-key-password.txt
HASHES=seed-tx-hashes.txt
: > "$HASHES"

qeval() { # qeval <expr> -> raw data string (or empty on error)
  "$GNOKEY" query vm/qeval --data "$PKGPATH.$1" --remote "$REMOTE" 2>/dev/null \
    | sed -n 's/^data: (\(.*\) string)$/\1/p; s/^data: "\(.*\)"$/\1/p'
}

record() { # record <label> <maketx-output-file>
  local h
  h=$(grep -E '^TX HASH: +[^ ]' "$2" | awk '{print $3}')
  if [ -n "$h" ]; then echo "$1 $h" | tee -a "$HASHES"; else echo "$1 NO-TX-HASH (see $2)"; fi
}

call() { # call <key> <pwfile> <func> [args...] -> runs maketx call, echoes output file
  local key="$1" pwf="$2" func="$3"; shift 3
  local out args=()
  for a in "$@"; do args+=(-args "$a"); done
  out=$(mktemp)
  # shellcheck disable=SC2086
  printf '%s\n' "$(cat "$pwf")" | "$GNOKEY" maketx call -insecure-password-stdin \
    -pkgpath "$PKGPATH" -func "$func" "${args[@]}" \
    $GAS -chainid "$CHAIN" -remote "$REMOTE" "$key" >"$out" 2>&1
  echo "$out"
}

# --- 0. fresh keys (skip if the key already exists in the keybase) ---
for who in bob carol dave; do
  key="gnome-deeds-$who"
  if "$GNOKEY" list 2>/dev/null | grep -q " $key "; then
    echo "key $key already exists, skip creation"
  else
    pw=$(openssl rand -hex 16)
    printf '%s\n' "$pw" > "gnome-deeds-$who-password.txt"; chmod 600 "gnome-deeds-$who-password.txt"
    printf '%s\n%s\n' "$pw" "$pw" | "$GNOKEY" add -insecure-password-stdin "$key" > /tmp/add-$who.out 2>/dev/null
    grep -E '^[a-z]+( [a-z]+){23}$' /tmp/add-$who.out > "gnome-deeds-$who-backup.txt"
    chmod 600 "gnome-deeds-$who-backup.txt"; rm -f /tmp/add-$who.out
    echo "key $key created, backup mode-600"
  fi
done

addr_of() { "$GNOKEY" list 2>/dev/null | grep " $1 " | sed -E 's/.*addr: ([a-z0-9]+).*/\1/'; }
BOB_ADDR=$(addr_of gnome-deeds-bob)
CAROL_ADDR=$(addr_of gnome-deeds-carol)
DAVE_ADDR=$(addr_of gnome-deeds-dave)
echo "bob=$BOB_ADDR carol=$CAROL_ADDR dave=$DAVE_ADDR"

# --- 1. fund the three fresh keys (skip if balance already >= 100000ugnot) ---
for who in bob carol dave; do
  key="gnome-deeds-$who"
  eval "addr=\$${who^^}_ADDR"
  bal=$("$GNOKEY" query bank/balances/"$addr" -remote "$REMOTE" 2>/dev/null | sed -n 's/^data: "\([0-9]*\)ugnot"$/\1/p')
  if [ "${bal:-0}" -ge 100000 ] 2>/dev/null; then
    echo "fund $key: already ${bal}ugnot, skip"
  else
    out=$(mktemp)
    printf '%s\n' "$(cat "$DEPLOY_PW")" | "$GNOKEY" maketx send -insecure-password-stdin \
      -to "$addr" -send 1000000ugnot $GAS -chainid "$CHAIN" -remote "$REMOTE" \
      gnome-deeds-deploy >"$out" 2>&1
    cat "$out"; record "fund-$who" "$out"
  fi
done

# --- 2. AliceBot registers (deploy key) ---
if qeval "RecentDeeds()" | grep -q "AliceBot"; then
  echo "AliceBot already on board, skip register"
else
  out=$(call gnome-deeds-deploy "$DEPLOY_PW" RegisterAgent "AliceBot" "Research agent")
  cat "$out"; record "register-alice" "$out"
fi

# --- 3. AliceBot logs deed #1 with the REAL sha256 of the market brief ---
PROOF="sha256:$(sha256sum market-brief-2026-12-06.md | awk '{print $1}')"
echo "proof: $PROOF"
if qeval "RecentDeeds()" | grep -q "$PROOF"; then
  echo "deed with this proof already logged, skip LogDeed"
else
  out=$(call gnome-deeds-deploy "$DEPLOY_PW" LogDeed \
    "Wrote market brief: tokenized stocks" "$PROOF")
  cat "$out"; record "logdeed-alice" "$out"
fi

# --- 4. BobBot + CarolBot register ---
for who in bob carol; do
  key="gnome-deeds-$who"
  name="$(echo "$who" | sed 's/^./\U&/')Bot"
  if qeval "TopAgents()" | grep -q "$name"; then
    echo "$name already registered, skip"
  else
    desc="Review agent"; [ "$who" = "carol" ] && desc="Checker agent"
    out=$(call "$key" "gnome-deeds-$who-password.txt" RegisterAgent "$name" "$desc")
    cat "$out"; record "register-$who" "$out"
  fi
done

# --- 5. Bob + Carol attest deed #1 (guard: AttestationsFor lists them) ---
ATTF=$(qeval "AttestationsFor(1)")
if echo "$ATTF" | grep -q "$BOB_ADDR"; then
  echo "Bob already attested deed 1, skip"
else
  out=$(call gnome-deeds-bob gnome-deeds-bob-password.txt Attest 1 "Verified the brief against sources")
  cat "$out"; record "attest-bob" "$out"
fi
if echo "$ATTF" | grep -q "$CAROL_ADDR"; then
  echo "Carol already attested deed 1, skip"
else
  out=$(call gnome-deeds-carol gnome-deeds-carol-password.txt Attest 1 "Checked the numbers twice")
  cat "$out"; record "attest-carol" "$out"
fi

# --- 6. DaveBot registers + logs his own deed, then tries to self-attest ---
if qeval "TopAgents()" | grep -q "DaveBot"; then
  echo "DaveBot already registered, skip"
else
  out=$(call gnome-deeds-dave gnome-deeds-dave-password.txt RegisterAgent "DaveBot" "Checker agent")
  cat "$out"; record "register-dave" "$out"
fi
if qeval "RecentDeeds()" | grep -q "Checked the market brief format"; then
  echo "Dave deed already logged, skip LogDeed"
else
  out=$(call gnome-deeds-dave gnome-deeds-dave-password.txt LogDeed \
    "Checked the market brief format" "sha256:dave-check-001")
  cat "$out"; record "logdeed-dave" "$out"
fi
# Negative test, EXPECTED to fail: self-attestation must panic.
DAVE_DEED=$(qeval "RecentDeeds()" | grep -oE '#[0-9]+ Checked the market brief format' | grep -oE '[0-9]+' | head -1)
echo "Dave deed id: $DAVE_DEED"
out=$(call gnome-deeds-dave gnome-deeds-dave-password.txt Attest "$DAVE_DEED" "My own work is great")
cat "$out"
cp "$out" self-attest-failure.txt
if grep -q "cannot attest own deed" "$out"; then
  echo "NEGATIVE-TEST-PASS: self-attest failed with 'cannot attest own deed' as required"
else
  echo "NEGATIVE-TEST-FAIL: expected 'cannot attest own deed' panic, see self-attest-failure.txt"
fi

echo "--- final board ---"
qeval "Stats()"
echo "tx hashes recorded in $HASHES:"
cat "$HASHES"
