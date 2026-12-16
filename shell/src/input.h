/* evdev: 5 одновременных касаний, геймпад, клавиатура */
#ifndef MAFE_INPUT_H
#define MAFE_INPUT_H

#include "mafe.h"

#define MAFE_MAX_TOUCH 5

typedef struct { int down; int x, y; } MTouch;
extern MTouch touches[MAFE_MAX_TOUCH];

int  input_init(void);
void input_close(void);
MEvent input_next(void);       /* EV_NONE, когда событий нет */
int  input_touch_count(void);

#endif
