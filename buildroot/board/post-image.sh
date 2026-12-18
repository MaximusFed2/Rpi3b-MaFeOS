#!/bin/bash
set -euo pipefail

BOARD_DIR="$(cd "$(dirname "$0")" && pwd)"
GENIMAGE_CFG="$BINARIES_DIR/genimage.cfg"
GENIMAGE_TMP="$BUILD_DIR/genimage.tmp"

FILES=()
for item in "$BINARIES_DIR"/*.dtb "$BINARIES_DIR"/rpi-firmware/*; do
  [ -e "$item" ] || continue
  FILES+=( "${item#"$BINARIES_DIR"/}" )
done
KERNEL="$(sed -n 's/^kernel=//p' "$BINARIES_DIR/rpi-firmware/config.txt" | head -n 1)"
if [ -z "$KERNEL" ] || [ ! -f "$BINARIES_DIR/$KERNEL" ]; then
  echo "Cannot find kernel image declared in rpi-firmware/config.txt: $KERNEL" >&2
  exit 1
fi
FILES+=( "$KERNEL" )
BOOT_FILES="$(printf '\\t\\t\\t\"%s\",\\n' "${FILES[@]}")"
sed "s|#BOOT_FILES#|${BOOT_FILES}|" "$BOARD_DIR/genimage.cfg.in" > "$GENIMAGE_CFG"

ROOTPATH_TMP="$(mktemp -d)"
trap 'rm -rf "$ROOTPATH_TMP"' EXIT
rm -rf "$GENIMAGE_TMP"
genimage --rootpath "$ROOTPATH_TMP" --tmppath "$GENIMAGE_TMP" \
  --inputpath "$BINARIES_DIR" --outputpath "$BINARIES_DIR" \
  --config "$GENIMAGE_CFG"
[ -s "$BINARIES_DIR/sdcard.img" ]
echo "Created $BINARIES_DIR/sdcard.img"
