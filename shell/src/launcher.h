#ifndef MAFE_LAUNCHER_H
#define MAFE_LAUNCHER_H

/* Запуск внешних игр/эмуляторов/плагинов */
int  launcher_run(const char *cmd);    /* синхронно, возвращает код выхода */
void launcher_async(const char *cmd);  /* асинхронно */

#endif
