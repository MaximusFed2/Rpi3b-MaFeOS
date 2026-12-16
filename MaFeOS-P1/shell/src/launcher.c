#include "launcher.h"
#include "config.h"

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <sys/types.h>
#include <sys/wait.h>
#include <fcntl.h>

#define LOG "/var/log/mafeos-games.log"

static void child_exec(const char *cmd)
{
  int fd = open(LOG, O_WRONLY | O_CREAT | O_APPEND, 0644);
  if (fd >= 0) {
    dup2(fd, STDOUT_FILENO);
    dup2(fd, STDERR_FILENO);
    if (fd > 2) close(fd);
  }
  execl("/bin/sh", "sh", "-c", cmd, (char *)NULL);
  _exit(127);
}

int launcher_run(const char *cmd)
{
  pid_t p = fork();
  int status = 0;
  if (!cmd || !*cmd) return -1;
  if (p < 0) { perror("fork"); return -1; }
  if (p == 0) child_exec(cmd);
  waitpid(p, &status, 0);
  mafe_log("launcher: '%s' -> %d", cmd, WEXITSTATUS(status));
  return WEXITSTATUS(status);
}

void launcher_async(const char *cmd)
{
  pid_t p = fork();
  if (!cmd || !*cmd) return;
  if (p < 0) { perror("fork"); return; }
  if (p == 0) child_exec(cmd);
}
