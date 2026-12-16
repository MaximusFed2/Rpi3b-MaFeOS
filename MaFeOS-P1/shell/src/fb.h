/* Прямая работа с /dev/fb0 — без X11 и без браузера */
#ifndef MAFE_FB_H
#define MAFE_FB_H

#include "mafe.h"

int  fb_init(void);
void fb_close(void);
int  fb_width(void);
int  fb_height(void);

MColor fb_rgb(uint8_t r, uint8_t g, uint8_t b);
void fb_clear(MColor c);
void fb_fill(MRect r, MColor c);
void fb_border(MRect r, MColor c, int t);
void fb_line(int x0, int y0, int x1, int y1, MColor c);
void fb_text(int x, int y, const char *s, int scale, MColor fg);
int  fb_text_width(const char *s, int scale);
void fb_present(void);

#endif
