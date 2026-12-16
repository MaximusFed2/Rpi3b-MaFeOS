#ifndef MAFE_APPS_H
#define MAFE_APPS_H

#include "mafe.h"

enum {
  APP_MAIN = 0, APP_LIBRARY, APP_FRIENDS, APP_MUSIC,
  APP_GAMES, APP_SETTINGS, APP_STEAM, APP_ONLINE
};

extern MApp apps[];
extern const char *app_labels[];

int  app_count(void);
const char *app_short(int i);
void app_switch(int i);
void apps_init(void);

#endif
