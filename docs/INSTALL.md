# Установка прошивки MaFe OS на Raspberry Pi 3B+

Это инструкция по **записи готовой прошивки** (не по установке поверх Raspberry Pi OS).
Сборку образа см. в [BUILD.md](BUILD.md).

## 1. Что понадобится

- Raspberry Pi 3B+ с официальным 7" DSI- сенсорным экраном (или SPI-экран с нужным `dtoverlay`).
- microSD на 16 ГБ+ (класс 10 / A1).
- Геймпад (USB или Bluetooth).
- Компьютер с Windows/Linux для записи карты.

## 2. Запись образа

После сборки у тебя будет `output/sdcard.img`.

**Windows:** BalenaEtcher или Rufus (выбрать `sdcard.img`,.device — SD-карта, Write).

**Linux:**
```bash
sudo dd if=sdcard.img of=/dev/sdX bs=4M conv=fsync status=progress
```
Вместо `sdX` укажи именно SD-карту (`lsblk`)!

## 3. Первая загрузка

1. Вставь карту, подключи экран и питание (рекомендуется 5В/2.5А).
2. При включении ядро грузится, затем сразу открывается шелл MaFe OS (логин не требуется).
3. При первом запуске шелл создаёт `/var/lib/mafeos/config` со значениями по умолчанию.
4. Если экран чёрный: проверь `dtoverlay=vc4-kms-v3d` в `config.txt` на boot-разделе карты.

## 4. Сенсорный экран

Официальный 7" DSI-экран определяется ядром автоматически. Для SPI-экранов добавь
соответствующий `dtoverlay` в `config.txt` (по инструкции производителя).

Проверить из шелла можно по SSH (dropbear включён по умолчанию, пользователь `root`):
```bash
ls -l /dev/fb0 /dev/input/event*
cat /proc/bus/input/devices | grep -A5 -i touch
```

Количество активных касаний отображается в строке состояния шелла (`TOUCH n/5`).

## 5. Геймпад

USB-геймпад работает сразу (HID). Bluetooth:
```bash
bluetoothctl
> power on
> scan on
> pair MAC
> connect MAC
```
Для pairing может понадобиться `BR2_PACKAGE_BLUEZ_UTILS` в defconfig.

Раскладка кнопок — в [CONTROLS.md](CONTROLS.md).

## 6. Сеть

Wi-Fi настраивается через `wpa_supplicant.conf` на boot-разделе или по SSH:
```bash
wpa_passphrase "SSID" "ПАРОЛЬ" >> /etc/wpa_supplicant.conf
```
`wpa_supplicant` стартует из `/etc/init.d/rcS`.

## 7. Обновление

Перезапиши SD новым `sdcard.img`. Настройки шелла находятся внутри rootfs
и при полной перезаписи сбрасываются — скопируй `/var/lib/mafeos/config` заранее,
если нужно сохранить библиотеку и друзей.
