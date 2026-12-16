#include "config.h"

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <sys/stat.h>
#include <sys/types.h>

#define MAX_ENTRIES 160

typedef struct { char key[64]; char val[320]; } Entry;
static Entry entries[MAX_ENTRIES];
static int nentries = 0;

void mafe_log(const char *fmt, ...)
{
  va_list ap;
  fprintf(stderr, "[MaFeOS] ");
  va_start(ap, fmt); vfprintf(stderr, fmt, ap); va_end(ap);
  fprintf(stderr, "\n");
}

int mafe_clamp(int v, int lo, int hi) { return v < lo ? lo : (v > hi ? hi : v); }
void mafe_sleep_ms(int ms) { usleep((useconds_t)ms * 1000); }

const char *cfg_get(const char *key, const char *def)
{
  int i;
  for (i = 0; i < nentries; i++)
    if (strcmp(entries[i].key, key) == 0) return entries[i].val;
  return def;
}

int cfg_get_int(const char *key, int def)
{
  const char *v = cfg_get(key, NULL);
  return v ? atoi(v) : def;
}

void cfg_set(const char *key, const char *val)
{
  int i;
  for (i = 0; i < nentries; i++) {
    if (strcmp(entries[i].key, key) == 0) {
      snprintf(entries[i].val, sizeof(entries[i].val), "%s", val ? val : "");
      return;
    }
  }
  if (nentries >= MAX_ENTRIES) return;
  snprintf(entries[nentries].key, sizeof(entries[0].key), "%s", key);
  snprintf(entries[nentries].val, sizeof(entries[0].val), "%s", val ? val : "");
  nentries++;
}

void cfg_set_int(const char *key, int val)
{
  char b[32];
  snprintf(b, sizeof(b), "%d", val);
  cfg_set(key, b);
}

void cfg_load(void)
{
  FILE *f = fopen(CFG_PATH, "r");
  char line[512];
  nentries = 0;
  if (!f) {
    cfg_set("theme", "standart");
    cfg_set("wallpaper", "standart");
    cfg_set("scale", "1");
    cfg_set("language", "ru");
    cfg_set("library.downloaded", "p1-guide,pixel-quest");
    cfg_set("library.favorites", "p1-guide");
    cfg_set("library.wishlist", "space-runner");
    cfg_set("friends.list", "MaFeFan,Kira,Roma");
    cfg_set("friends.online", "MaFeFan,Kira");
    cfg_set("music.track", "0");
    return;
  }
  while (fgets(line, sizeof(line), f)) {
    char *eq = strchr(line, '=');
    char *nl = strchr(line, '\n');
    if (!eq) continue;
    if (nl) *nl = 0;
    *eq = 0;
    if (nentries >= MAX_ENTRIES) break;
    snprintf(entries[nentries].key, sizeof(entries[0].key), "%.*s", (int)sizeof(entries[0].key) - 1, line);
    snprintf(entries[nentries].val, sizeof(entries[0].val), "%.*s", (int)sizeof(entries[0].val) - 1, eq + 1);
    nentries++;
  }
  fclose(f);
}

void cfg_save(void)
{
  FILE *f;
  int i;
  mkdir("/var/lib/mafeos", 0755);
  f = fopen(CFG_PATH, "w");
  if (!f) { perror(CFG_PATH); return; }
  for (i = 0; i < nentries; i++) fprintf(f, "%s=%s\n", entries[i].key, entries[i].val);
  fclose(f);
}

/* ── Списки (comma-separated) ─────────────────────────────── */
int cfg_list_has(const char *key, const char *id)
{
  const char *v = cfg_get(key, "");
  char buf[512];
  char *tok, *save = NULL;
  snprintf(buf, sizeof(buf), "%s", v);
  for (tok = strtok_r(buf, ",", &save); tok; tok = strtok_r(NULL, ",", &save))
    if (strcmp(tok, id) == 0) return 1;
  return 0;
}

void cfg_list_set(const char *key, const char *id, int add)
{
  char cur[512], out[600] = {0};
  char *tok, *save = NULL;
  snprintf(cur, sizeof(cur), "%s", cfg_get(key, ""));
  if (add && !cfg_list_has(key, id)) {
    snprintf(out, sizeof(out), "%s%s%s", cur, cur[0] ? "," : "", id);
  } else if (!add) {
    for (tok = strtok_r(cur, ",", &save); tok; tok = strtok_r(NULL, ",", &save)) {
      if (strcmp(tok, id) == 0) continue;
      if (out[0]) strcat(out, ",");
      strcat(out, tok);
    }
  } else {
    return;
  }
  cfg_set(key, out);
  cfg_save();
}

void cfg_list_remove(const char *key, const char *id) { cfg_list_set(key, id, 0); }
