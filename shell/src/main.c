/* MaFe OS — точка входа шелла (без X11, без браузера) */
#include "mafe.h"
#include "fb.h"
#include "input.h"
#include "config.h"
#include "apps.h"
#include "ui.h"

#include <signal.h>
#include <stdio.h>
#include <string.h>

static volatile int got_signal = 0;
static void on_signal(int sig) { (void)sig; got_signal = 1; }

int main(void)
{
  signal(SIGINT, on_signal);
  signal(SIGTERM, on_signal);

  mafe_log("MaFe OS %s: start", MAFE_VERSION);
  cfg_load();

  if (fb_init() < 0) {
    fprintf(stderr, "MaFe OS: не удалось открыть /dev/fb0\n");
    return 1;
  }
  input_init();
  apps_init();
  ui_init();

  mafe_log("framebuffer %dx%d, input devices ready", fb_width(), fb_height());
  ui_toast("MaFe OS ready - 5 touch points");
  ui.need_draw = 1;

  while (ui.running && !got_signal) {
    MEvent e = input_next();
    if (e.type != EV_NONE) ui_handle(&e);

    {
      int n = input_touch_count();
      if (n != ui.touch_points) { ui.touch_points = n; ui.need_draw = 1; }
    }

    if (ui.need_draw) { ui_draw(); ui.need_draw = 0; }
    mafe_sleep_ms(18);
  }

  input_close();
  fb_close();
  cfg_save();
  mafe_log("shutdown");
  return 0;
}
