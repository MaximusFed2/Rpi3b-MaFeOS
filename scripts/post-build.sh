#!/bin/sh
# Вызывается Buildroot после сборки rootfs
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TARGET_DIR="${TARGET_DIR:-$1}"

mkdir -p "$TARGET_DIR/usr/share/mafeos" "$TARGET_DIR/var/lib/mafeos"
chmod +x "$TARGET_DIR/etc/init.d/rcS" 2>/dev/null || true

# По желанию положить веб-версию MaFe Online (нужен Chromium в defconfig)
if [ "${MAFE_INCLUDE_ONLINE:-0}" = "1" ] && [ -f "$ROOT/legacy/web-prototype/apps/mafe-online.html" ]; then
  cp "$ROOT/legacy/web-prototype/apps/mafe-online.html" "$TARGET_DIR/usr/share/mafeos/mafe-online.html"
  echo "MaFe Online добавлен в rootfs"
fi

echo "MaFe OS post-build: OK"
