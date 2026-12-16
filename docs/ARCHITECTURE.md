# Архитектура MaFe OS 1.0

## Зачем так

Цель — максимально лёгкая система, которая грузится и сразу открывает игровой лаунчер.
Поэтому исключены X11/Wayland, браузер, GLib/GTK и динамические языки в основе.
Остаётся: Linux + libc + наш C-шелл.

## Слои

```
┌──────────────────────────────────────────────┐
│ Пользовательские игры / RetroArch / Steam   │  дочерние процессы
├──────────────────────────────────────────────┤
│ mafe-shell (C, ~2MB)                         │
│  main → input → ui → apps → launcher         │
│  fb (/dev/fb0)  config (/var/lib/mafeos)   │
├──────────────────────────────────────────────┤
│ SysV init + eudev + busybox + dropbear      │  rootfs Buildroot
├──────────────────────────────────────────────┤
│ Linux 5.10 (rpi): DRM VC4 → fb0, evdev, HID  │
├──────────────────────────────────────────────┤
│ RPi firmware (bootcode.bin, start.elf)       │  SD-карта
└──────────────────────────────────────────────┘
```

## Модули шелла

| Файл | Ответственность |
|---|---|
| `main.c` | инициализация, главный цикл `input_next → ui_handle → ui_draw`, 18 мс на кадр |
| `fb.c` | mmap `/dev/fb0`, RGB565/RGB888, `fill/line/text/present` (shadow buffer) |
| `font.c` | встроенный 5×7 ASCII-шрифт, 475 байт, без TTF |
| `input.c` | evdev: ABS_MT_SLOT/TRACKING_ID/X/Y, геймпад (BTN_A..BTN_MODE, HAT, ABS_X/Y), клавиатура; очередь и жесты |
| `ui.c` | две панели, статус, dock, оверлеи, тосты, модалки, фокус и навигация |
| `apps.c` | реестр приложений и их состояние (Main, Library, Friends, Music, Games, Settings, Steam, Online) |
| `config.c` | key=value в `/var/lib/mafeos/config`, списки через запятую |
| `launcher.c` | `fork/execl("/bin/sh")`, логи в `/var/log/mafeos-games.log` |

## Жесты (input.c → EV_GESTURE_*)

Накапливается maximum simultaneous touches и центр; при отпускании всех пальцев:
- 2 пальца и перемещение > 90 px → назад;
- 3 пальца быстро → B.Home;
- 4 пальца → микро-меню;
- 5 пальцев → главное меню.

## Приложения как данные

`MApp` — это таблица указателей: `count`, `at`, `activate`, `draw_detail`,
`enter`, `leave`, `event`. Общая навигация (фокус, прокрутка, A/B/Y/Home) живёт в
`ui.c` и не дублируется в приложениях. Приложение может перехватить событие,
вернув `1` из `event` (например, D-pad в плеере).

## Игры

`/usr/share/mafeos/plugins/*.plugin` — файлы вида:

```
title=RetroArch
exec=retroarch --fullscreen
```

Шелл читает их при входе в Games; A запускает команду через `fork/exec` и
возвращается в меню после выхода процесса. Стандартный пример нативной игры —
`shell/src/native-demo.c` (анимация на `/dev/fb0`).

## Почему не Rust/Zig/Python

C + libc достаточно для framebuffer и evdev, инструменты уже есть в Buildroot,
а бинарник получается минимальным — это прямо соответствует цели «облегчить ОС».
