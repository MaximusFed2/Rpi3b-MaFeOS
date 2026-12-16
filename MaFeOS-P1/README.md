# MaFe OS 1.0 — самостоятельная ОС для Raspberry Pi 3B+

**Не оболочка поверх Raspberry Pi OS.** Это отдельная прошивка: своё ядро Linux,
свой rootfs, свой `init` и свой графический шелл. Загружается с SD-карты напрямую.
Собрана через **Buildroot**, без X11, без браузера, без тяжёлых библиотек рабочего стола.

Признание: предыдущая версия проекта была kiosk-приложением поверх Raspberry Pi OS —
это была не та архитектура. Она перенесена в `legacy/web-prototype/` как наработка
(там же лежит оригинальный MaFe Online 1.2.1).

---

## Что внутри

| Слой | Реализация |
|---|---|
| Загрузка | RPi firmware + свой Linux 5.10 (rpi-5.10.y), `vc4-kms-v3d` → `/dev/fb0` |
| Rootfs | Buildroot, SysV init, eudev, ~256 МБ ext4; SSH (dropbear), Wi‑Fi (wpa_supplicant) |
| Шелл | Свой C-код: прямая отрисовка в `/dev/fb0`, ввод через `/dev/input/event*`, 5×7 шрифт без внешних библиотек |
| Ввод | evdev: до 5 одновременных касаний, жесты 2/3/4/5 пальцев, геймпад, клавиатура |
| Приложения | Main, Library, Friends, Music (3 экрана), Games, Settings, Steam bridge, Online |
| Игры | Плагины `.plugin`: ретро-эмуляторы (RetroArch), нативные игры, Steam-мост |
| Хранение | `/var/lib/mafeos/config` (простой key=value) |

## Управление

| Действие | Касание | Геймпад |
|---|---|---|
| Перемещение | касание пункта | L-стик / D-pad |
| Подтвердить | касание | A |
| Назад | жест 2 пальца | B |
| Микро-меню | 4 пальца | Y |
| B.Home меню | 3 пальца | Home / Start |
| Главное меню | 5 пальцев | Select |
| Сменить раздел | — | D-pad Left/Right |
| Музыка: треки/перемотка | — | D-pad / A / X |

Плеер: A — пауза, Left/Right — трек, Up/Down — ±10 сек, X — повтор.

## Сборка

Нужно Linux-окружение (WSL2, Docker или GitHub Actions). Сборка полностью
автоматизирована:

```bash
# Локально в WSL2 / Linux
./scripts/build.sh

# Или через Docker на Windows
docker build -t mafeos-build .
docker run --rm -v %cd%:/out mafeos-build sh -c "/mafeos/scripts/build.sh && cp -av /mafeos/output /out/"
```

Или просто нажми **Actions → Build MaFe OS firmware → Run workflow** в GitHub —
артефакт `mafe-os-sdcard` будет готов через 20–40 минут.

Подробности: [docs/BUILD.md](docs/BUILD.md), архитектура — [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Про Steam — честно

Официальный Steam для Linux существует только под **x86_64**. На ARM (Raspberry Pi 3B+)
нативный Steam-клиент не запускается — это не вопрос настроек. Реализованный мост
поддерживает диагностику, загрузку Workshop-контента через `steamcmd` под Box86/Box64
и Steam Link для стриминга с ПК. Подробности: [docs/STEAM.md](docs/STEAM.md).

## Структура

```
buildroot/
  configs/mafe_os_defconfig        конфигурация сборки
  configs/mafe_os_kernel.config    фрагмент ядра (DRM VC4, evdev, HID, звук)
  package/mafe-shell/              пакет Buildroot для шелла
  rootfs-overlay/                  inittab, rcS, config.txt, плагины
shell/src/                         C-шелл: fb, font, input, ui, apps, config, launcher
tools/mafe-steam-bridge            Steam-мост (POSIX sh)
scripts/                           сборка и хуки Buildroot
.github/workflows/build.yml        сборка в GitHub Actions
legacy/web-prototype/              старый веб-прототип + MaFe Online 1.2.1 (справка)
```

## Известные ограничения

- Интерфейс шелла рисуется встроенным ASCII-шрифтом 5×7 — поэтому подписи
  на английском (как в набросках). Кириллица потребует подключить TTF/FreeType.
- Масштаб меняется в Settings и сохраняется в конфиге; размер framebuffer задаётся
  ядром и `config.txt`.
- Точки касаний считаются в координатах framebuffer; для нестандартного тачскрина
  может потребоваться калибровка в ядре.
- MaFe Online — веб-приложение; без браузера в прошивке оно доступно только как
  справка. Можно добавить `BR2_PACKAGE_CHROMIUM` и `MAFE_INCLUDE_ONLINE=1`.
