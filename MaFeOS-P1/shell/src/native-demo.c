/* Пример нативной игры MaFe OS: анимация прямоугольника на /dev/fb0.
   Демонстрирует, как пользовательские игры запускаются из раздела Games. */
#include <fcntl.h>
#include <unistd.h>
#include <sys/mman.h>
#include <sys/ioctl.h>
#include <linux/fb.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <stdint.h>

int main(void)
{
  struct fb_var_screeninfo v;
  struct fb_fix_screeninfo f;
  int fd = open("/dev/fb0", O_RDWR);
  unsigned char *mem;
  size_t size;
  int x, y, frame;

  if (fd < 0) { perror("/dev/fb0"); return 1; }
  if (ioctl(fd, FBIOGET_VSCREENINFO, &v) || ioctl(fd, FBIOGET_FSCREENINFO, &f)) {
    perror("fb ioctl"); close(fd); return 1;
  }
  size = (size_t)f.line_length * (size_t)v.yres;
  mem = mmap(NULL, size, PROT_READ | PROT_WRITE, MAP_SHARED, fd, 0);
  if (mem == MAP_FAILED) { perror("mmap"); close(fd); return 1; }

  for (frame = 0; frame < 120; frame++) {
    int bx = (frame * 7) % (v.xres > 120 ? v.xres - 120 : 1);
    int by = (frame * 3) % (v.yres > 90 ? v.yres - 90 : 1);
    memset(mem, frame % 2 ? 0x10 : 0x08, size);
    for (y = 0; y < 80 && by + y < (int)v.yres; y++)
      for (x = 0; x < 110 && bx + x < (int)v.xres; x++) {
        unsigned char *p = mem + (size_t)(by + y) * f.line_length + (size_t)(bx + x) * (v.bits_per_pixel / 8);
        if (v.bits_per_pixel == 16) { uint16_t c = (uint16_t)((frame * 2048) & 0xFFFF); memcpy(p, &c, 2); }
        else { p[0] = (unsigned char)(frame * 2); p[1] = (unsigned char)(frame); p[2] = 200; }
      }
    usleep(25000);
  }
  munmap(mem, size);
  close(fd);
  printf("MaFe native demo finished\n");
  return 0;
}
