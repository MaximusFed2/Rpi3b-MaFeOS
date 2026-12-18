#include "input.h"

#include <dirent.h>
#include <fcntl.h>
#include <unistd.h>
#include <string.h>
#include <stdio.h>
#include <poll.h>
#include <time.h>
#include <stdlib.h>
#include <linux/input.h>
#include <sys/ioctl.h>

#define MAX_FDS 16
#define QUEUE 12

typedef enum { K_NONE, K_TOUCH, K_PAD, K_KEY } KKind;

typedef struct {
  int fd;
  KKind kind;
  unsigned char keybits[(KEY_MAX + 1) / 8];
} Dev;

static Dev devs[MAX_FDS];
static int ndev = 0;
static MEvent queue[QUEUE];
static int qhead = 0, qtail = 0;

MTouch touches[MAFE_MAX_TOUCH];

/* жест */
static int g_active = 0, g_max = 0, g_cx = 0, g_cy = 0, g_moved = 0;
static long long g_start_ms = 0, g_last_stick_ms = 0;

static long long monotonic_ms(void)
{
  struct timespec ts;
  if (clock_gettime(CLOCK_MONOTONIC, &ts) != 0) return 0;
  return (long long)ts.tv_sec * 1000LL + ts.tv_nsec / 1000000LL;
}

static void push(MEvent e)
{
  int next = (qtail + 1) % QUEUE;
  if (next == qhead) return;
  queue[qtail] = e;
  qtail = next;
}

static void gesture_begin(void)
{
  g_active = 1; g_max = 0; g_moved = 0; g_start_ms = monotonic_ms();
  int x = 0, y = 0, n = 0, i;
  for (i = 0; i < MAFE_MAX_TOUCH; i++) if (touches[i].down) { x += touches[i].x; y += touches[i].y; n++; }
  if (n) { g_cx = x / n; g_cy = y / n; }
}

static void gesture_update(void)
{
  int x = 0, y = 0, n = 0, i;
  for (i = 0; i < MAFE_MAX_TOUCH; i++) if (touches[i].down) { x += touches[i].x; y += touches[i].y; n++; }
  g_max = n > g_max ? n : g_max;
  if (n) {
    int dx = x / n - g_cx, dy = y / n - g_cy;
    int d = dx * dx + dy * dy;
    if (d > g_moved) g_moved = d;
  }
}

static void gesture_end(void)
{
  int quick = monotonic_ms() - g_start_ms < 500 && g_moved < 2500;
  MEvent e = {0};
  if (quick) {
    if (g_max == 3) e.type = EV_GESTURE_3_HOME;
    else if (g_max == 4) e.type = EV_GESTURE_4_MICRO;
    else if (g_max >= 5) e.type = EV_GESTURE_5_MAIN;
  } else if (g_max == 2 && g_moved > 8100) {
    e.type = EV_GESTURE_2_BACK;
  }
  if (e.type != EV_NONE) push(e);
  g_active = 0; g_max = 0;
}

static int bit(const unsigned char *bits, int n) { return (bits[n / 8] >> (n % 8)) & 1; }

static KKind classify(int fd)
{
  unsigned char ev[(EV_MAX + 1) / 8], absb[(ABS_MAX + 1) / 8];
  char name[128] = {0};
  if (ioctl(fd, EVIOCGBIT(0, sizeof(ev)), ev) < 0) return K_NONE;
  if (bit(ev, EV_ABS)) {
    ioctl(fd, EVIOCGBIT(EV_ABS, sizeof(absb)), absb);
    if (bit(absb, ABS_MT_SLOT) || bit(absb, ABS_MT_POSITION_X)) return K_TOUCH;
  }
  ioctl(fd, EVIOCGNAME(sizeof(name)), name);
  if (bit(ev, EV_KEY) && (bit(devs[ndev].keybits, BTN_A) ||
      strstr(name, "Gamepad") || strstr(name, "gamepad") || strstr(name, "pad"))) return K_PAD;
  if (bit(ev, EV_KEY)) return K_KEY;
  return K_NONE;
}

int input_init(void)
{
  DIR *d = opendir("/dev/input");
  struct dirent *de;
  memset(touches, 0, sizeof(touches));
  if (!d) { perror("/dev/input"); return -1; }
  while ((de = readdir(d)) && ndev < MAX_FDS) {
    char path[64];
    int fd;
    if (strncmp(de->d_name, "event", 5) != 0) continue;
    snprintf(path, sizeof(path), "/dev/input/%.*s", (int)sizeof(path) - 14, de->d_name);
    fd = open(path, O_RDONLY | O_NONBLOCK);
    if (fd < 0) continue;
    memset(&devs[ndev], 0, sizeof(devs[ndev]));
    devs[ndev].fd = fd;
    ioctl(fd, EVIOCGBIT(EV_KEY, sizeof(devs[ndev].keybits)), devs[ndev].keybits);
    devs[ndev].kind = classify(fd);
    if (devs[ndev].kind == K_NONE) { close(fd); continue; }
    ndev++;
  }
  closedir(d);
  return ndev;
}

void input_close(void)
{
  int i;
  for (i = 0; i < ndev; i++) close(devs[i].fd);
  ndev = 0;
}

int input_touch_count(void)
{
  int n = 0, i;
  for (i = 0; i < MAFE_MAX_TOUCH; i++) if (touches[i].down) n++;
  return n;
}

static MEvent from_key(int code, int pressed)
{
  MEvent e = {0};
  if (!pressed) return e;
  switch (code) {
    case BTN_A: case KEY_ENTER: e.type = EV_BTN_A; break;
    case BTN_B: e.type = EV_BTN_B; break;
    case BTN_X: e.type = EV_BTN_X; break;
    case BTN_Y: e.type = EV_BTN_Y; break;
    case BTN_MODE: e.type = EV_BTN_HOME; break;
    case BTN_SELECT: case KEY_ESC: e.type = EV_BTN_B; break;
    case BTN_START: case KEY_F1: e.type = EV_BTN_HOME; break;
    case KEY_F2: e.type = EV_BTN_Y; break;
    case KEY_UP: e.type = EV_BTN_UP; break;
    case KEY_DOWN: e.type = EV_BTN_DOWN; break;
    case KEY_LEFT: e.type = EV_BTN_LEFT; break;
    case KEY_RIGHT: e.type = EV_BTN_RIGHT; break;
    case BTN_TL: e.type = EV_BTN_L1; break;
    case BTN_TR: e.type = EV_BTN_R1; break;
    default: break;
  }
  return e;
}

static void handle_pad(const struct input_event *ev, Dev *d)
{
  MEvent e = {0};
  if (ev->type == EV_KEY) {
    e = from_key(ev->code, ev->value == 1);
    if (e.type != EV_NONE) push(e);
    return;
  }
  if (ev->type == EV_ABS) {
    if (ev->code == ABS_HAT0X && ev->value != 0) {
      e.type = ev->value > 0 ? EV_BTN_RIGHT : EV_BTN_LEFT; push(e);
    } else if (ev->code == ABS_HAT0Y && ev->value != 0) {
      e.type = ev->value > 0 ? EV_BTN_DOWN : EV_BTN_UP; push(e);
    } else if ((ev->code == ABS_X || ev->code == ABS_Y) && abs(ev->value) > 20000) {
      int dir = ev->code == ABS_X ? (ev->value > 0 ? EV_BTN_RIGHT : EV_BTN_LEFT)
                                  : (ev->value > 0 ? EV_BTN_DOWN : EV_BTN_UP);
      long long now = monotonic_ms();
      if (now - g_last_stick_ms > 250) { e.type = dir; push(e); g_last_stick_ms = now; }
    }
  }
}

static void handle_touch(const struct input_event *ev, Dev *d)
{
  static int slot = 0;
  MEvent e = {0};
  if (ev->type == EV_ABS) {
    switch (ev->code) {
      case ABS_MT_SLOT: slot = ev->value; break;
      case ABS_MT_TRACKING_ID:
        if (slot < 0 || slot >= MAFE_MAX_TOUCH) break;
        if (ev->value >= 0) {
          touches[slot].down = 1;
          if (!g_active) gesture_begin();
          e.type = EV_TOUCH_DOWN; e.slot = slot; e.x = touches[slot].x; e.y = touches[slot].y; push(e);
        } else if (touches[slot].down) {
          touches[slot].down = 0;
          e.type = EV_TOUCH_UP; e.slot = slot; e.x = touches[slot].x; e.y = touches[slot].y; push(e);
          if (g_active) gesture_update();
        }
        break;
      case ABS_MT_POSITION_X:
        if (slot >= 0 && slot < MAFE_MAX_TOUCH) touches[slot].x = ev->value;
        break;
      case ABS_MT_POSITION_Y:
        if (slot >= 0 && slot < MAFE_MAX_TOUCH) touches[slot].y = ev->value;
        break;
      default: break;
    }
    if (g_active && (ev->code == ABS_MT_POSITION_X || ev->code == ABS_MT_POSITION_Y)) {
      gesture_update();
      e.type = EV_TOUCH_MOVE; e.slot = slot; e.x = touches[slot > 4 ? 0 : slot].x; e.y = touches[slot > 4 ? 0 : slot].y; push(e);
    }
  }
  if (g_active && input_touch_count() == 0) gesture_end();
}

MEvent input_next(void)
{
  struct pollfd pfds[MAX_FDS];
  int i, r;
  MEvent e;
  if (qhead != qtail) { e = queue[qhead]; qhead = (qhead + 1) % QUEUE; return e; }
  for (i = 0; i < ndev; i++) { pfds[i].fd = devs[i].fd; pfds[i].events = POLLIN; pfds[i].revents = 0; }
  if (!ndev) { e.type = EV_NONE; return e; }
  r = poll(pfds, (nfds_t)ndev, 0);
  if (r <= 0) { e.type = EV_NONE; return e; }
  for (i = 0; i < ndev; i++) {
    if (!pfds[i].revents) continue;
    struct input_event ev;
    while (read(devs[i].fd, &ev, sizeof(ev)) == (ssize_t)sizeof(ev)) {
      if (devs[i].kind == K_TOUCH) handle_touch(&ev, &devs[i]);
      else if (devs[i].kind == K_PAD) handle_pad(&ev, &devs[i]);
      else {
        if (ev.type == EV_KEY) { MEvent k = from_key(ev.code, ev.value == 1); if (k.type != EV_NONE) push(k); }
      }
    }
  }
  if (qhead != qtail) { e = queue[qhead]; qhead = (qhead + 1) % QUEUE; return e; }
  e.type = EV_NONE;
  return e;
}
