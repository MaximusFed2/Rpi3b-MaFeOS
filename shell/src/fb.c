#include "fb.h"
#include "font.h"

#include <fcntl.h>
#include <unistd.h>
#include <sys/mman.h>
#include <sys/ioctl.h>
#include <linux/fb.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static int fd = -1;
static int W = 0, H = 0, BPP = 0, STRIDE = 0;
static unsigned char *fbmem = NULL, *back = NULL;
static size_t fb_map_size = 0;
static uint32_t rshift, gshift, bshift, rmask, gmask, bmask;

MColor fb_rgb(uint8_t r, uint8_t g, uint8_t b)
{
  MColor c; c.r = r; c.g = g; c.b = b; return c;
}

int fb_init(void)
{
  struct fb_var_screeninfo v;
  struct fb_fix_screeninfo f;
  size_t size;

  fd = open("/dev/fb0", O_RDWR);
  if (fd < 0) { perror("/dev/fb0"); return -1; }
  if (ioctl(fd, FBIOGET_VSCREENINFO, &v) < 0 ||
      ioctl(fd, FBIOGET_FSCREENINFO, &f) < 0) {
    perror("fb ioctl"); close(fd); fd = -1; return -1;
  }
  W = (int)v.xres; H = (int)v.yres; BPP = (int)v.bits_per_pixel;
  rshift = v.red.offset;    rmask = ((uint32_t)1 << v.red.length) - 1;
  gshift = v.green.offset;  gmask = ((uint32_t)1 << v.green.length) - 1;
  bshift = v.blue.offset;   bmask = ((uint32_t)1 << v.blue.length) - 1;
  if (BPP != 16 && BPP != 24 && BPP != 32) {
    fprintf(stderr, "MaFe OS: неподдерживаемый bpp=%d\n", BPP);
    close(fd); fd = -1; return -1;
  }
  STRIDE = (int)f.line_length ? (int)f.line_length : W * (BPP / 8);
  size = (size_t)STRIDE * (size_t)(v.yres_virtual ? (int)v.yres_virtual : H);
  fb_map_size = size;
  fbmem = mmap(NULL, fb_map_size, PROT_READ | PROT_WRITE, MAP_SHARED, fd, 0);
  if (fbmem == MAP_FAILED) { perror("fb mmap"); close(fd); fd = -1; return -1; }
  back = (unsigned char *)malloc(fb_map_size);
  if (!back) { munmap(fbmem, size); close(fd); fd = -1; return -1; }
  memset(back, 0, fb_map_size);
  fb_clear(fb_rgb(10, 14, 23));
  fb_present();
  return 0;
}

void fb_close(void)
{
  if (!fbmem) return;
  if (fb_map_size) munmap(fbmem, fb_map_size);
  free(back);
  if (fd >= 0) close(fd);
  fbmem = back = NULL; fb_map_size = 0; fd = -1;
}

int fb_width(void)  { return W; }
int fb_height(void) { return H; }

static uint32_t pack(MColor c)
{
  uint32_t r = (uint32_t)c.r * rmask / 255;
  uint32_t g = (uint32_t)c.g * gmask / 255;
  uint32_t b = (uint32_t)c.b * bmask / 255;
  return (r << rshift) | (g << gshift) | (b << bshift);
}

static void put(int x, int y, MColor c)
{
  if (x < 0 || y < 0 || x >= W || y >= H || !back) return;
  uint32_t px = pack(c);
  unsigned char *p = back + (size_t)y * STRIDE + (size_t)x * (BPP / 8);
  if (BPP == 16) { uint16_t v = (uint16_t)px; memcpy(p, &v, 2); }
  else if (BPP == 24) { p[0] = (unsigned char)px; p[1] = (unsigned char)(px >> 8); p[2] = (unsigned char)(px >> 16); }
  else { uint32_t v = px; memcpy(p, &v, 4); }
}

void fb_clear(MColor c) { if (back) fb_fill((MRect){ 0, 0, W, H }, c); }

void fb_fill(MRect r, MColor c)
{
  int x, y;
  if (!back) return;
  if (r.x < 0) { r.w += r.x; r.x = 0; }
  if (r.y < 0) { r.h += r.y; r.y = 0; }
  if (r.x + r.w > W) r.w = W - r.x;
  if (r.y + r.h > H) r.h = H - r.y;
  if (r.w <= 0 || r.h <= 0) return;
  uint32_t px = pack(c);
  for (y = r.y; y < r.y + r.h; y++) {
    unsigned char *p = back + (size_t)y * STRIDE + (size_t)r.x * (BPP / 8);
    for (x = 0; x < r.w; x++) {
      if (BPP == 16) { uint16_t v = (uint16_t)px; memcpy(p + x * 2, &v, 2); }
      else if (BPP == 24) { p[x*3] = (unsigned char)px; p[x*3+1] = (unsigned char)(px>>8); p[x*3+2] = (unsigned char)(px>>16); }
      else { uint32_t v = px; memcpy(p + x * 4, &v, 4); }
    }
  }
}

void fb_border(MRect r, MColor c, int t)
{
  if (t < 1) t = 1;
  fb_fill((MRect){ r.x, r.y, r.w, t }, c);
  fb_fill((MRect){ r.x, r.y + r.h - t, r.w, t }, c);
  fb_fill((MRect){ r.x, r.y, t, r.h }, c);
  fb_fill((MRect){ r.x + r.w - t, r.y, t, r.h }, c);
}

void fb_line(int x0, int y0, int x1, int y1, MColor c)
{
  int dx = x1 > x0 ? x1 - x0 : x0 - x1;
  int dy = y1 > y0 ? y1 - y0 : y0 - y1;
  int sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx - dy;
  for (;;) {
    put(x0, y0, c);
    if (x0 == x1 && y0 == y1) break;
    int e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x0 += sx; }
    if (e2 < dx) { err += dx; y0 += sy; }
  }
}

void fb_text(int x, int y, const char *s, int scale, MColor fg)
{
  int cx = x;
  if (!s || scale < 1) return;
  for (; *s; s++) {
    const unsigned char *g = font_glyph((unsigned char)*s);
    int col, row;
    for (col = 0; col < FONT_W; col++) {
      for (row = 0; row < FONT_H; row++) {
        if (g[col] & (1u << row))
          fb_fill((MRect){ cx + col * scale, y + row * scale, scale, scale }, fg);
      }
    }
    cx += 6 * scale;
  }
}

int fb_text_width(const char *s, int scale)
{
  if (!s) return 0;
  return (int)strlen(s) * 6 * scale - scale;
}

void fb_present(void)
{
  if (!fbmem || !back) return;
  memcpy(fbmem, back, (size_t)STRIDE * (size_t)H);
}
