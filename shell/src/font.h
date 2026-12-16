/* 5×7 ASCII-шрифт (без внешних файлов и библиотек) */
#ifndef MAFE_FONT_H
#define MAFE_FONT_H

/* 5 байт на символ, бит 0..4 — столбец слева направо, бит 0 сверху */
const unsigned char *font_glyph(unsigned char c);
#define FONT_W 5
#define FONT_H 7

#endif
