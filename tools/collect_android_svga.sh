#!/usr/bin/env bash
set -euo pipefail

# Android SVGA Collector for SVGA Slim
# Collects server-delivered .svga assets via adb logcat, debuggable app cache, or log files.

OUT_DIR="./collected_svga"
MODE="live"
PKG=""
LOG_FILE=""
DEVICE_SERIAL=""
ADB_BIN=""

usage() {
  cat <<'EOF'
Usage: collect_android_svga.sh [options]

Modes:
  --live               Listen to live `adb logcat` (press Ctrl+C to stop & download) [default]
  --dump               Dump current `adb logcat -d` buffer, extract URLs & download
  --pkg <package>      Pull cached .svga files from a debuggable app via `adb run-as`
  --log <file>         Extract .svga URLs from an existing .log/.txt/.json/.har file & download

Options:
  -o, --out <dir>      Output directory (default: ./collected_svga)
  -s, --serial <id>    Target adb device serial (`adb -s <id>`)
  --adb <path>         Explicit path to adb binary
  -h, --help           Show this help

After collection, drag the output folder directly into SVGA Slim!
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --live) MODE="live"; shift ;;
    --dump) MODE="dump"; shift ;;
    --pkg) MODE="pkg"; PKG="${2:-}"; shift 2 ;;
    --log) MODE="log"; LOG_FILE="${2:-}"; shift 2 ;;
    -o|--out) OUT_DIR="${2:-}"; shift 2 ;;
    -s|--serial) DEVICE_SERIAL="${2:-}"; shift 2 ;;
    --adb) ADB_BIN="${2:-}"; shift 2 ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown option: $1" >&2; usage; exit 1 ;;
  esac
done

resolve_adb() {
  if [[ -n "$ADB_BIN" && -x "$ADB_BIN" ]]; then
    echo "$ADB_BIN"
    return 0
  fi
  if command -v adb >/dev/null 2>&1; then
    command -v adb
    return 0
  fi
  local candidates=(
    "${ANDROID_HOME:-}/platform-tools/adb"
    "${ANDROID_SDK_ROOT:-}/platform-tools/adb"
    "$HOME/Library/Android/sdk/platform-tools/adb"
    "$HOME/Android/Sdk/platform-tools/adb"
    "/opt/homebrew/bin/adb"
    "/usr/local/bin/adb"
  )
  for c in "${candidates[@]}"; do
    if [[ -n "$c" && -x "$c" ]]; then
      echo "$c"
      return 0
    fi
  done
  return 1
}

ADB=()
if [[ "$MODE" != "log" ]]; then
  if ! RESOLVED_ADB=$(resolve_adb); then
    echo "Error: 'adb' not found in PATH or standard Android SDK locations." >&2
    echo "Tips:" >&2
    echo "  1. Add Android SDK platform-tools to PATH, e.g.:" >&2
    echo "     export PATH=\"\$HOME/Library/Android/sdk/platform-tools:\$PATH\"" >&2
    echo "  2. Or pass --adb /path/to/adb" >&2
    echo "  3. Or use --log <file> to extract from a local log/HAR file without adb." >&2
    exit 1
  fi
  ADB=("$RESOLVED_ADB")
  if [[ -n "$DEVICE_SERIAL" ]]; then
    ADB=("$RESOLVED_ADB" -s "$DEVICE_SERIAL")
  fi
fi

mkdir -p "$OUT_DIR"

extract_and_download() {
  local input_file="$1"
  local url_list="$OUT_DIR/svga_urls.txt"

  python3 - "$input_file" "$url_list" <<'PY'
import re, sys

in_path, out_path = sys.argv[1], sys.argv[2]
with open(in_path, "r", encoding="utf-8", errors="ignore") as f:
    text = f.read().replace("\\/", "/")

urls = re.findall(r'https?://[^\s"\'<>\\`\])]+?\.svga(?:\?[^\s"\'<>\\`\])]*)?', text, re.IGNORECASE)
seen = []
seen_set = set()
for u in urls:
    if u not in seen_set:
        seen_set.add(u)
        seen.append(u)

with open(out_path, "w", encoding="utf-8") as f:
    for u in seen:
        f.write(u + "\n")

print(f"Found {len(seen)} unique .svga URL(s).")
PY

  local count
  count=$(wc -l < "$url_list" | tr -d ' ')
  if [[ "$count" -eq 0 ]]; then
    echo "No .svga URLs found."
    return 0
  fi

  echo "Downloading $count file(s) into $OUT_DIR ..."
  local idx=0
  while IFS= read -r url; do
    [[ -z "$url" ]] && continue
    idx=$((idx + 1))
    local base
    base=$(python3 -c 'import sys, urllib.parse as up; p = up.urlparse(sys.argv[1]).path.rstrip("/").split("/")[-1]; print(up.unquote(p) or "remote.svga")' "$url")
    base="${base//[^a-zA-Z0-9._-]/_}"
    local target="$OUT_DIR/$base"
    if [[ -e "$target" ]]; then
      target="$OUT_DIR/${idx}_${base}"
    fi
    if curl -fsSL --connect-timeout 10 --max-time 30 -o "$target" "$url"; then
      echo "  [OK] $base"
    else
      echo "  [FAIL] $url" >&2
      rm -f "$target"
    fi
  done < "$url_list"

  echo ""
  echo "Done! Drag '$OUT_DIR' into SVGA Slim to inspect & optimize."
}

case "$MODE" in
  log)
    if [[ -z "$LOG_FILE" || ! -f "$LOG_FILE" ]]; then
      echo "Error: log file not found: $LOG_FILE" >&2
      exit 1
    fi
    extract_and_download "$LOG_FILE"
    ;;

  dump)
    TMP_LOG=$(mktemp)
    trap 'rm -f "$TMP_LOG"' EXIT
    echo "Dumping adb logcat buffer..."
    "${ADB[@]}" logcat -d > "$TMP_LOG"
    extract_and_download "$TMP_LOG"
    ;;

  live)
    TMP_LOG=$(mktemp)
    trap 'rm -f "$TMP_LOG"' EXIT
    echo "Listening to adb logcat... Browse your app to trigger SVGA animations."
    echo "Press Ctrl+C when finished to extract & download all .svga URLs."
    "${ADB[@]}" logcat -c || true
    LOGCAT_PID=""
    trap 'if [[ -n "$LOGCAT_PID" ]]; then kill "$LOGCAT_PID" 2>/dev/null || true; fi' INT
    "${ADB[@]}" logcat > "$TMP_LOG" &
    LOGCAT_PID=$!
    wait "$LOGCAT_PID" 2>/dev/null || true
    trap - INT
    echo ""
    extract_and_download "$TMP_LOG"
    ;;

  pkg)
    if [[ -z "$PKG" ]]; then
      echo "Error: --pkg <package_name> is required" >&2
      exit 1
    fi
    echo "Scanning internal & external cache for $PKG..."
    PULLED=0

    # 1. Internal cache/files via run-as (debuggable apps)
    REMOTE_FILES=$("${ADB[@]}" shell "run-as $PKG find cache files -type f 2>/dev/null" | tr -d '\r' || true)
    while IFS= read -r rpath; do
      [[ -z "$rpath" ]] && continue
      local_name=$(basename "$rpath")
      if [[ "$local_name" == *.svga ]]; then
        "${ADB[@]}" exec-out "run-as $PKG cat '$rpath'" > "$OUT_DIR/$local_name"
        echo "  [PULLED internal] $local_name"
        PULLED=$((PULLED + 1))
      else
        HDR=$("${ADB[@]}" exec-out "run-as $PKG head -c 2 '$rpath'" | xxd -p 2>/dev/null || true)
        if [[ "$HDR" == "789c" || "$HDR" == "78da" || "$HDR" == "7801" ]]; then
          "${ADB[@]}" exec-out "run-as $PKG cat '$rpath'" > "$OUT_DIR/${local_name}.svga"
          echo "  [PULLED zlib->svga] ${local_name}.svga"
          PULLED=$((PULLED + 1))
        fi
      fi
    done <<< "$REMOTE_FILES"

    # 2. External cache/files (/sdcard/Android/data/<pkg>/)
    EXT_FILES=$("${ADB[@]}" shell "find /sdcard/Android/data/$PKG/cache /sdcard/Android/data/$PKG/files -type f -iname '*.svga' 2>/dev/null" | tr -d '\r' || true)
    while IFS= read -r epath; do
      [[ -z "$epath" ]] && continue
      local_name=$(basename "$epath")
      "${ADB[@]}" pull "$epath" "$OUT_DIR/$local_name" >/dev/null 2>&1 && {
        echo "  [PULLED external] $local_name"
        PULLED=$((PULLED + 1))
      } || true
    done <<< "$EXT_FILES"

    echo "Pulled $PULLED file(s) into $OUT_DIR. Drag '$OUT_DIR' into SVGA Slim!"
    ;;
esac
