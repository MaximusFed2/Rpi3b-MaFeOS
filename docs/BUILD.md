# Сборка и запись прошивки

## Вариант 1: GitHub Actions (самый простой)

1. Залей папку проекта в GitHub-репозиторий.
2. Открой **Actions → Build MaFe OS firmware → Run workflow**.
3. После сборки скачай артефакт `mafe-os-sdcard` → `sdcard.img`.
4. Запиши на SD: `sudo dd if=sdcard.img of=/dev/sdX bs=4M conv=fsync`.

## Вариант 2: WSL2 на этом Windows-ПК

Buildroot не работает на NTFS/файлах из `/mnt/c` — нужна настоящая ext4 внутри WSL.

```bash
wsl
sudo apt update && sudo apt install -y build-essential git wget cpio unzip rsync bc file libssl-dev
cd ~
git clone <твой-репозиторий> MaFeOS-P1
cd MaFeOS-P1
chmod +x scripts/*.sh tools/mafe-steam-bridge
./scripts/build.sh
```

Образ появится в `~/MaFeOS-P1/output/sdcard.img`. Скопируй его в Windows через
`/mnt/c/Users/...` и запиши через Rufus или BalenaEtcher.

## Вариант 3: Docker на Windows

```powershell
docker build -t mafeos-build .
docker run --rm -v ${PWD}:/out mafeos-build `
  sh -c "/mafeos/scripts/build.sh && cp -av /mafeos/output /out/"
```

## Что можно поменять перед сборкой

`buildroot/configs/mafe_os_defconfig`:

| Переменная | Смысл |
|---|---|
| `BR2_LINUX_KERNEL_CUSTOM_REPO_VERSION` | версия ядра (по умолчанию `rpi-5.10.y`) |
| `BR2_TARGET_ROOTFS_EXT2_SIZE` | размер rootfs (по умолчанию 256 МБ) |
| `.plugin` в `usr/share/mafeos/plugins` | ретро-эмуляторы и свои игры подключаются здесь; готового пакета RetroArch в Buildroot 2024.02 нет |
| `BR2_PACKAGE_DROPBEAR` | SSH-доступ по сети |
| `BR2_PACKAGE_WPA_SUPPLICANT` | Wi-Fi |

Дополнительно в окружении сборки:

```bash
MAFE_INCLUDE_ONLINE=1 ./scripts/build.sh   # положить mafe-online.html в rootfs
BR_VERSION=2024.02.x ./scripts/build.sh    # версия Buildroot
```

## Логи и отладка

- Лог шелла: `stderr` консоли `tty1` (или `dmesg` при `console=ttyAMA0`).
- Лог запущенных игр: `/var/log/mafeos-games.log` внутри rootfs.
- Конфиг: `/var/lib/mafeos/config`.
- Если экран чёрный: проверь `dtoverlay=vc4-kms-v3d` в `boot/config.txt` и
  что `/dev/fb0` существует (`ls -l /dev/fb0` через SSH).
- Если касания не работают: `cat /proc/bus/input/devices` — должно быть устройство
  с `ABS_MT_*`. Для нестандартных экранов нужна калибровка в драйвере ядра.

## Обновление

Пересобери прошивку и запиши заново. Конфиг пользователя лежит в rootfs
(`/var/lib/mafeos/config`), поэтому при полной перезаписи SD он сбросится.
