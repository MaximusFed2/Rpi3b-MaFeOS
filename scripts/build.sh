#!/bin/sh
# ============================================================
# Сборка прошивки MaFe OS через Buildroot (Linux / WSL / Docker / CI)
# ============================================================
set -e

# Buildroot не работает с PATH, содержащим пробелы (часто приходит из Windows/WSL)
export PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BR_VERSION="${BR_VERSION:-2024.02.x}"
WORK="${WORK:-/tmp/mafeos-buildroot}"
JOBS="$(nproc 2>/dev/null || echo 2)"

echo "MaFe OS build"
echo "  repo:      $ROOT"
echo "  buildroot: $BR_VERSION"
echo "  work dir:  $WORK"
echo "  jobs:      $JOBS"

if [ ! -d "$WORK/.git" ]; then
  git clone --depth 1 -b "$BR_VERSION" https://github.com/buildroot/buildroot.git "$WORK"
fi

# Buildroot не переносит пробелы в BR2_EXTERNAL — используем symlink без пробелов
EXT="$ROOT/buildroot"
case "$EXT" in
  *" "*) ln -sfn "$EXT" /tmp/mafeos-external; EXT=/tmp/mafeos-external ;;
esac

chmod 755 "$ROOT/buildroot/board/post-image.sh"
test -x "$ROOT/buildroot/board/post-image.sh"

cd "$WORK"
make BR2_EXTERNAL="$EXT" mafe_os_defconfig
make -j"$JOBS"

mkdir -p "$ROOT/output"
cp -v "$WORK"/output/images/* "$ROOT/output/"
if [ ! -s "$ROOT/output/sdcard.img" ]; then
  echo "Ошибка: Buildroot не создал output/sdcard.img" >&2
  exit 1
fi
echo ""
echo "Готово! Образ: $ROOT/output/sdcard.img"
echo "Запись: sudo dd if=sdcard.img of=/dev/sdX bs=4M conv=fsync"
