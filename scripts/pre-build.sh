#!/bin/sh
# Вызывается Buildroot перед сборкой пакетов
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
echo "MaFe OS pre-build: проверка исходников в $ROOT"
test -f "$ROOT/shell/src/main.c" || { echo "Нет shell/src/main.c"; exit 1; }
test -f "$ROOT/buildroot/configs/mafe_os_defconfig" || { echo "Нет defconfig"; exit 1; }
echo "MaFe OS pre-build: OK"
