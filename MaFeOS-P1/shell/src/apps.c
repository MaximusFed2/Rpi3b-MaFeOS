/* Приложения MaFe OS: Main / Library / Friends / Music / Games / Settings / Steam / Online */
#include "apps.h"
#include "ui.h"
#include "fb.h"
#include "config.h"
#include "launcher.h"

#include <dirent.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

#define MAX_ITEMS 32
#define MAX_PLUGINS 16

static MItem items[MAX_ITEMS];
static char plugin_title[MAX_PLUGINS][64];
static char plugin_exec[MAX_PLUGINS][256];
static int plugin_count = 0;

const char *app_labels[] = {
  "MAIN", "LIBRARY", "FRIENDS", "MUSIC", "GAMES", "SETTINGS", "STEAM", "ONLINE"
};
MApp apps[8];
int app_count(void) { return 8; }
const char *app_short(int i) { return app_labels[mafe_clamp(i, 0, 7)]; }

void app_switch(int i)
{
  i = mafe_clamp(i, 0, 7);
  if (apps[ui.app].leave) apps[ui.app].leave();
  ui.app = i;
  ui.sub = 0; ui.focus = 0; ui.scroll = 0; ui.overlay = 0;
  if (apps[i].enter) apps[i].enter(0);
  ui.need_draw = 1;
}

static MItem *mk(int i, const char *id, const char *title, const char *sub, const char *icon, int badge)
{
  MItem *it = &items[mafe_clamp(i, 0, MAX_ITEMS - 1)];
  memset(it, 0, sizeof(*it));
  snprintf(it->id, sizeof(it->id), "%s", id ? id : "");
  snprintf(it->title, sizeof(it->title), "%s", title ? title : "");
  snprintf(it->subtitle, sizeof(it->subtitle), "%s", sub ? sub : "");
  snprintf(it->icon, sizeof(it->icon), "%s", icon ? icon : "*");
  it->badge = badge;
  return it;
}

/* ══════════════════ MAIN ══════════════════ */
static int main_count(void) { return 8; }
static MItem *main_at(int i)
{
  const char *t[] = { "Games", "Friends", "Music menu", "Library menu",
    "MaFe Online", "Steam bridge", "Settings", "B.Home menu" };
  const char *s[] = { "Retro + native games", "Users online", "Genres, playlists, player",
    "Downloads and favorites", "Account and friends", "Workshop / Steam Link",
    "Themes and controls", "Turn off / wallpapers" };
  const char *ic[] = { "G", "F", "M", "L", "O", "S", "T", "H" };
  return mk(i, t[i], t[i], s[i], ic[i], i == 1 ? 1 : 0);
}
static void main_activate(MItem *it)
{
  int i = ui.focus;
  if (i == 0) app_switch(APP_GAMES);
  else if (i == 1) app_switch(APP_FRIENDS);
  else if (i == 2) app_switch(APP_MUSIC);
  else if (i == 3) app_switch(APP_LIBRARY);
  else if (i == 4) app_switch(APP_ONLINE);
  else if (i == 5) app_switch(APP_STEAM);
  else if (i == 6) app_switch(APP_SETTINGS);
  else { ui.overlay = 2; ui.focus = 0; }
  (void)it;
}
static void main_detail(MRect a)
{
  int i;
  char buf[96];
  fb_text(a.x + 16, a.y + 14, "MAIN MENU", 3, theme.accent);
  fb_text(a.x + 16, a.y + 58, "MaFe OS 1.0 - Raspberry Pi 3B+", 1, theme.dim);
  fb_text(a.x + 16, a.y + 78, "Touch: 5 simultaneous points  |  Gamepad: A/B/X/Y/Home", 1, theme.text);
  for (i = 0; i < 8; i++) {
    MRect r = { a.x + 16 + (i % 4) * ((a.w - 32) / 4), a.y + 130 + (i / 4) * 96,
      (a.w - 32) / 4 - 10, 84 };
    fb_fill(r, i == ui.focus ? theme.accent2 : theme.panel2);
    if (i == ui.focus) fb_border(r, theme.accent, 2);
    fb_text(r.x + 12, r.y + 14, main_at(i)->icon, 3, theme.accent);
    fb_text(r.x + 12, r.y + 54, main_at(i)->title, 1, theme.text);
  }
  snprintf(buf, sizeof(buf), "Games: 2 recent  |  Friends: online  |  Other: Music / Online / Web");
  fb_text(a.x + 16, a.y + a.h - 50, buf, 1, theme.dim);
  fb_text(a.x + 16, a.y + a.h - 30, "B = back   Y = micro menu   HOME = B.Home", 1, theme.accent);
}

/* ══════════════════ LIBRARY ══════════════════ */
static const char *game_ids[] = { "p1-guide", "pixel-quest", "space-runner", "dungeon-run", "mafe-racer", "retro-jump" };
static const char *game_names[] = { "MaFe P1 Guide", "Pixel Quest", "Space Runner", "Dungeon Run", "MaFe Racer", "Retro Jump" };
static const char *game_descs[] = { "Build manual", "Pixel adventure", "Space runner", "Exclusive dungeon", "Retro racing", "Jump arcade" };
#define NGAME ((int)(sizeof(game_ids) / sizeof(game_ids[0])))
static const char *lib_filters[] = { "ALL GAMES", "DOWNLOADED", "FAVORITES", "WISHLIST" };
static const char *lib_keys[] = { "", "library.downloaded", "library.favorites", "library.wishlist" };

static int lib_visible(int i)
{
  const char *f = lib_keys[mafe_clamp(ui.sub, 0, 3)];
  if (!f[0]) return 1;
  return cfg_list_has(f, game_ids[i]);
}
static int lib_count(void)
{
  int i, n = 0;
  for (i = 0; i < NGAME; i++) if (lib_visible(i)) n++;
  return n;
}
static int game_index_at(int idx)
{
  int i, n = 0;
  for (i = 0; i < NGAME; i++) if (lib_visible(i)) { if (n == idx) return i; n++; }
  return -1;
}
static MItem *lib_at(int idx)
{
  int gi = game_index_at(idx);
  if (gi < 0) return mk(idx, "", "-", "", "-", 0);
  return mk(idx, game_ids[gi], game_names[gi], game_descs[gi], ">", 0);
}
static void lib_activate(MItem *it)
{
  int gi = game_index_at(ui.focus);
  if (gi < 0) return;
  if (cfg_list_has("library.downloaded", game_ids[gi])) {
    cfg_list_remove("library.downloaded", game_ids[gi]);
    ui_toast("Removed from device");
  } else {
    cfg_list_set("library.downloaded", game_ids[gi], 1);
    cfg_list_remove("library.wishlist", game_ids[gi]);
    ui_toast("Game downloaded");
  }
  (void)it;
}
static int lib_event(MEvent *e)
{
  if (e->type == EV_BTN_LEFT || e->type == EV_BTN_RIGHT) {
    ui.sub = mafe_clamp(ui.sub + (e->type == EV_BTN_RIGHT ? 1 : -1), 0, 3);
    ui.focus = 0; ui.scroll = 0; return 1;
  }
  if (e->type == EV_BTN_X) {
    int gi = game_index_at(ui.focus);
    if (gi >= 0) {
      if (cfg_list_has("library.favorites", game_ids[gi])) {
        cfg_list_remove("library.favorites", game_ids[gi]); ui_toast("Removed from favorites");
      } else {
        cfg_list_set("library.favorites", game_ids[gi], 1); ui_toast("Added to favorites");
      }
    }
    return 1;
  }
  return 0;
}
static void lib_detail(MRect a)
{
  char b[120];
  fb_text(a.x + 16, a.y + 14, "LIBRARY", 3, theme.accent);
  fb_text(a.x + 16, a.y + 58, lib_filters[mafe_clamp(ui.sub, 0, 3)], 2, theme.text);
  snprintf(b, sizeof(b), "Games: %d", lib_count());
  fb_text(a.x + 16, a.y + 100, b, 1, theme.dim);
  fb_text(a.x + 16, a.y + a.h - 90, "A = download / remove", 1, theme.text);
  fb_text(a.x + 16, a.y + a.h - 70, "X = toggle favorite", 1, theme.text);
  fb_text(a.x + 16, a.y + a.h - 50, "LEFT/RIGHT = section", 1, theme.text);
  fb_text(a.x + 16, a.y + a.h - 30, "B = main menu", 1, theme.accent);
}

/* ══════════════════ FRIENDS ══════════════════ */
static const char *fr_filters[] = { "ALL FRIENDS", "FAVORITES", "REQUESTS", "NEW USERS" };
static int fr_count(void)
{
  if (ui.sub == 2) return 1;
  if (ui.sub == 3) return 3;
  if (ui.sub == 1) {
    const char *fav = cfg_get("friends.favorites", "MaFeFan");
    return fav[0] ? 1 : 0;
  }
  {
    const char *l = cfg_get("friends.list", "MaFeFan,Kira,Roma");
    int n = 0;
    if (!l[0]) return 0;
    n = 1;
    while (*l) { if (*l == ',') n++; l++; }
    return n;
  }
}
static MItem *fr_at(int i)
{
  if (ui.sub == 2) return mk(i, "req", "NewPlayer", "Wants to be your friend", "?", 1);
  if (ui.sub == 3) {
    const char *n[] = { "AlexGamer", "Luna", "MaFeDev" };
    return mk(i, n[mafe_clamp(i, 0, 2)], n[mafe_clamp(i, 0, 2)], "Send friend request", "+", 0);
  }
  {
    const char *l = cfg_get("friends.list", "MaFeFan,Kira,Roma");
    char cur[64] = {0}; int k = 0;
    const char *p = l;
    while (*p) {
      const char *c = strchr(p, ',');
      int len = c ? (int)(c - p) : (int)strlen(p);
      if (k == i) { memcpy(cur, p, (size_t)(len < 63 ? len : 63)); break; }
      k++;
      if (!c) break;
      p = c + 1;
    }
    return mk(i, cur, cur, "Online / offline", "@", cfg_list_has("friends.online", cur) ? 1 : 0);
  }
}
static void fr_activate(MItem *it)
{
  if (ui.sub == 2) {
    cfg_list_set("friends.list", "NewPlayer", 1);
    cfg_list_set("friends.online", "NewPlayer", 1);
    cfg_set("friends.requests", "");
    ui_toast("Request accepted");
  } else if (ui.sub == 3) {
    ui_toast("Friend request sent");
  } else {
    if (cfg_list_has("friends.favorites", it->title)) {
      cfg_list_remove("friends.favorites", it->title); ui_toast("Removed from favorites");
    } else {
      cfg_list_set("friends.favorites", it->title, 1); ui_toast("Added to favorites");
    }
  }
}
static int fr_event(MEvent *e)
{
  if (e->type == EV_BTN_LEFT || e->type == EV_BTN_RIGHT) {
    ui.sub = mafe_clamp(ui.sub + (e->type == EV_BTN_RIGHT ? 1 : -1), 0, 3);
    ui.focus = 0; return 1;
  }
  if (e->type == EV_BTN_X) {
    if (ui.sub == 2) { cfg_set("friends.requests", ""); ui_toast("Request rejected"); }
    else if (ui.sub == 0) { MItem *it = fr_at(ui.focus); if (it && it->title[0]) { cfg_list_remove("friends.list", it->title); ui_toast("Friend removed"); } }
    return 1;
  }
  return 0;
}
static void fr_detail(MRect a)
{
  fb_text(a.x + 16, a.y + 14, "FRIENDS", 3, theme.accent);
  fb_text(a.x + 16, a.y + 58, fr_filters[mafe_clamp(ui.sub, 0, 3)], 2, theme.text);
  fb_text(a.x + 16, a.y + a.h - 90, "A = accept / favorite / request", 1, theme.text);
  fb_text(a.x + 16, a.y + a.h - 70, "X = reject / remove", 1, theme.text);
  fb_text(a.x + 16, a.y + a.h - 50, "LEFT/RIGHT = section", 1, theme.text);
  fb_text(a.x + 16, a.y + a.h - 30, "B = main menu", 1, theme.accent);
}

/* ══════════════════ MUSIC ══════════════════ */
typedef struct { const char *title, *artist; int dur; } Track;
static const Track tracks[] = {
  { "Start Up", "MaFe Sound", 132 }, { "Neon Drive", "Synth Lab", 184 },
  { "Pixel Dreams", "8bit Guy", 96 }, { "Lost in Space", "EFHT", 215 },
  { "QWERTY Song", "Web Radio", 173 }
};
#define NTRACK ((int)(sizeof(tracks) / sizeof(tracks[0])))
static const char *genres[] = { "Local music", "Steam music", "MaFe music", "Web music" };
static const char *genre_desc[] = { "Music on device", "Steam soundtracks", "Online playback", "Internet picks" };
static int music_pos = 0, music_playing = 0, music_repeat = 0;
static time_t music_tick_time = 0;

static void music_tick(void)
{
  time_t now = time(NULL);
  if (!music_playing) { music_tick_time = now; return; }
  if (!music_tick_time) { music_tick_time = now; return; }
  if (now > music_tick_time) {
    music_pos += (int)(now - music_tick_time);
    music_tick_time = now;
    if (music_pos >= tracks[mafe_clamp(ui.value, 0, NTRACK - 1)].dur) {
      if (music_repeat) music_pos = 0;
      else { ui.value = (ui.value + 1) % NTRACK; music_pos = 0; }
    }
  }
}
static int music_count(void) { return ui.sub == 0 ? 4 : (ui.sub == 1 ? NTRACK : 6); }
static MItem *music_at(int i)
{
  if (ui.sub == 0) return mk(i, genres[i], genres[i], genre_desc[i], ">", 0);
  if (ui.sub == 1) {
    char sub[64];
    snprintf(sub, sizeof(sub), "%s - %d sec", tracks[i].artist, tracks[i].dur);
    return mk(i, tracks[i].title, tracks[i].title, sub, ">", i == ui.value ? 1 : 0);
  }
  {
    const char *t[] = { "Play/Pause", "Previous", "Next", "-10 sec", "+10 sec", "Repeat" };
    return mk(i, t[i], t[i], "Player control", ">", 0);
  }
}
static void music_activate(MItem *it)
{
  (void)it;
  if (ui.sub == 0) { ui.sub = 1; ui.focus = 0; ui.value = 0; }
  else if (ui.sub == 1) { ui.value = ui.focus; music_pos = 0; music_playing = 1; ui.sub = 2; ui.focus = 0; }
  else {
    switch (ui.focus) {
      case 0: music_playing = !music_playing; break;
      case 1: ui.value = (ui.value - 1 + NTRACK) % NTRACK; music_pos = 0; break;
      case 2: ui.value = (ui.value + 1) % NTRACK; music_pos = 0; break;
      case 3: music_pos = mafe_clamp(music_pos - 10, 0, tracks[ui.value].dur); break;
      case 4: music_pos = mafe_clamp(music_pos + 10, 0, tracks[ui.value].dur); break;
      case 5: music_repeat = !music_repeat; ui_toast(music_repeat ? "Repeat ON" : "Repeat OFF"); break;
      default: break;
    }
  }
  music_tick_time = time(NULL);
}
static int music_event(MEvent *e)
{
  if (ui.sub == 2) {
    if (e->type == EV_BTN_LEFT)  { ui.value = (ui.value - 1 + NTRACK) % NTRACK; music_pos = 0; return 1; }
    if (e->type == EV_BTN_RIGHT) { ui.value = (ui.value + 1) % NTRACK; music_pos = 0; return 1; }
    if (e->type == EV_BTN_UP)    { music_pos = mafe_clamp(music_pos + 10, 0, tracks[ui.value].dur); return 1; }
    if (e->type == EV_BTN_DOWN)  { music_pos = mafe_clamp(music_pos - 10, 0, tracks[ui.value].dur); return 1; }
    if (e->type == EV_BTN_X)     { music_repeat = !music_repeat; return 1; }
  } else if (e->type == EV_BTN_LEFT || e->type == EV_BTN_RIGHT) {
    ui.sub = e->type == EV_BTN_RIGHT && ui.sub == 0 ? 1 : 0;
    ui.focus = 0; return 1;
  }
  return 0;
}
static void music_enter(int sub)
{
  ui.value = cfg_get_int("music.track", 0);
  if (ui.value >= NTRACK) ui.value = 0;
  music_tick_time = time(NULL);
  (void)sub;
}
static void music_leave(void) { cfg_set_int("music.track", ui.value); cfg_save(); }
static void music_detail(MRect a)
{
  int i;
  char b[100];
  if (ui.sub == 0) {
    fb_text(a.x + 16, a.y + 14, "MUSIC MENU 1/3", 3, theme.accent);
    fb_text(a.x + 16, a.y + 58, "Choose source", 1, theme.dim);
    for (i = 0; i < 4; i++) {
      MRect r = { a.x + 16 + (i % 2) * ((a.w - 32) / 2), a.y + 100 + (i / 2) * 120,
        (a.w - 32) / 2 - 12, 104 };
      fb_fill(r, theme.panel2);
      if (ui.focus == i) fb_border(r, theme.accent, 3);
      fb_text(r.x + 16, r.y + 18, genres[i], 2, theme.text);
      fb_text(r.x + 16, r.y + 60, genre_desc[i], 1, theme.dim);
    }
  } else if (ui.sub == 1) {
    fb_text(a.x + 16, a.y + 14, "MUSIC MENU 2/3", 3, theme.accent);
    fb_text(a.x + 16, a.y + 58, "Playlist", 1, theme.dim);
    for (i = 0; i < NTRACK; i++) {
      MRect r = { a.x + 16, a.y + 96 + i * 56, a.w - 32, 48 };
      fb_fill(r, i == ui.focus ? theme.accent2 : theme.panel2);
      snprintf(b, sizeof(b), "%d. %s - %s", i + 1, tracks[i].title, tracks[i].artist);
      fb_text(r.x + 10, r.y + 12, b, 1, theme.text);
    }
  } else {
    const Track *t = &tracks[mafe_clamp(ui.value, 0, NTRACK - 1)];
    int pct = t->dur ? music_pos * (a.w - 60) / t->dur : 0;
    music_tick();
    fb_text(a.x + 16, a.y + 14, "MUSIC MENU 3/3", 3, theme.accent);
    fb_text(a.x + 16, a.y + 76, t->title, 3, theme.text);
    fb_text(a.x + 16, a.y + 118, t->artist, 1, theme.dim);
    fb_fill((MRect){ a.x + 16, a.y + 160, a.w - 32, 18 }, theme.panel2);
    fb_fill((MRect){ a.x + 16, a.y + 160, pct, 18 }, theme.accent);
    fb_text(a.x + 16, a.y + 196, music_playing ? "PLAYING" : "PAUSED", 2,
      music_playing ? theme.success : theme.dim);
    snprintf(b, sizeof(b), "%d / %d sec   Repeat: %s", music_pos, t->dur, music_repeat ? "ON" : "OFF");
    fb_text(a.x + 16, a.y + 232, b, 1, theme.dim);
    fb_text(a.x + 16, a.y + a.h - 90, "A=play/pause  LEFT/RIGHT=track  UP/DWN=+/-10s  X=repeat", 1, theme.accent);
  }
}

/* ══════════════════ GAMES / PLUGINS ══════════════════ */
static void load_plugins(void)
{
  DIR *d = opendir("/usr/share/mafeos/plugins");
  struct dirent *de;
  plugin_count = 0;
  if (d) {
    while ((de = readdir(d)) && plugin_count < MAX_PLUGINS) {
      size_t l = strlen(de->d_name);
      if (l < 8 || strcmp(de->d_name + l - 7, ".plugin") != 0) continue;
      char path[160], line[300];
      FILE *f;
      snprintf(path, sizeof(path), "/usr/share/mafeos/plugins/%s", de->d_name);
      f = fopen(path, "r");
      if (!f) continue;
      plugin_title[plugin_count][0] = 0;
      plugin_exec[plugin_count][0] = 0;
      while (fgets(line, sizeof(line), f)) {
        char *eq = strchr(line, '='), *nl = strchr(line, '\n');
        if (!eq) continue;
        if (nl) *nl = 0;
        *eq = 0;
        if (strcmp(line, "title") == 0) snprintf(plugin_title[plugin_count], 64, "%s", eq + 1);
        if (strcmp(line, "exec") == 0) snprintf(plugin_exec[plugin_count], 256, "%s", eq + 1);
      }
      fclose(f);
      if (plugin_title[plugin_count][0] && plugin_exec[plugin_count][0]) plugin_count++;
    }
    closedir(d);
  }
  if (!plugin_count) {
    snprintf(plugin_title[0], 64, "%s", "RetroArch (install core)");
    snprintf(plugin_exec[0], 256, "%s", "retroarch");
    snprintf(plugin_title[1], 64, "%s", "Native MaFe game");
    snprintf(plugin_exec[1], 256, "%s", "/usr/bin/mafe-native-demo");
    snprintf(plugin_title[2], 64, "%s", "Steam bridge");
    snprintf(plugin_exec[2], 256, "%s", "mafe-steam-bridge status");
    plugin_count = 3;
  }
}
static int games_count(void) { return plugin_count; }
static MItem *games_at(int i)
{
  return mk(i, plugin_title[i], plugin_title[i], plugin_exec[i], ">", 0);
}
static void games_activate(MItem *it)
{
  (void)it;
  ui_toast("Launching...");
  ui.need_draw = 1;
  launcher_run(plugin_exec[mafe_clamp(ui.focus, 0, plugin_count - 1)]);
  ui_toast("Game finished. Log: /var/log/mafeos-games.log");
}
static void games_detail(MRect a)
{
  int i;
  fb_text(a.x + 16, a.y + 14, "GAMES", 3, theme.accent);
  fb_text(a.x + 16, a.y + 58, "Launchers and emulators", 1, theme.dim);
  for (i = 0; i < plugin_count && i < 12; i++) {
    MRect r = { a.x + 16, a.y + 96 + i * 52, a.w - 32, 46 };
    fb_fill(r, i == ui.focus ? theme.accent2 : theme.panel2);
    fb_text(r.x + 10, r.y + 12, plugin_title[i], 1, theme.text);
  }
  fb_text(a.x + 16, a.y + a.h - 50, "A = launch  |  Log: /var/log/mafeos-games.log", 1, theme.accent);
}
static void games_enter(int sub) { load_plugins(); (void)sub; }

/* ══════════════════ SETTINGS ══════════════════ */
static const char *themes[] = { "standart", "light", "draw1", "draw2", "minimal", "lost_in_space", "efht" };
static const char *walls[] = { "standart", "draw1", "draw2", "minimal", "lost_in_space", "efht" };
static int set_count(void) { return 8; }
static MItem *set_at(int i)
{
  const char *t[] = { "Theme", "Wallpaper", "UI scale", "Touch dots", "Sound",
    "Gamepad", "Reset config", "About" };
  const char *s[] = { cfg_get("theme", "standart"), cfg_get("wallpaper", "standart"),
    cfg_get("scale", "1"), cfg_get("showTouches", "1"), cfg_get("sound", "1"),
    "A/B/X/Y/Home", "Restore defaults", "MaFe OS 1.0" };
  return mk(i, t[i], t[i], s[i], ">", 0);
}
static int idx_in(const char *v, const char **arr, int n)
{
  int i;
  for (i = 0; i < n; i++) if (strcmp(v, arr[i]) == 0) return i;
  return 0;
}
static void set_activate(MItem *it)
{
  char b[32];
  (void)it;
  switch (ui.focus) {
    case 0: {
      int i = idx_in(cfg_get("theme", "standart"), themes, 7);
      ui_set_theme(themes[(i + 1) % 7]); ui_toast("Theme changed"); break;
    }
    case 1: {
      int i = idx_in(cfg_get("wallpaper", "standart"), walls, 6);
      ui_set_wallpaper(walls[(i + 1) % 6]); ui_toast("Wallpaper changed"); break;
    }
    case 2: {
      const char *v = cfg_get("scale", "1");
      float f = (float)atof(v);
      if (f > 0.95f && f < 1.05f) snprintf(b, sizeof(b), "1.1");
      else if (f < 0.95f) snprintf(b, sizeof(b), "1");
      else if (f < 1.15f) snprintf(b, sizeof(b), "1.2");
      else snprintf(b, sizeof(b), "0.9");
      cfg_set("scale", b); cfg_save();
      ui_toast("Scale saved (applies after reboot)"); break;
    }
    case 3: {
      int v = !cfg_get_int("showTouches", 1);
      cfg_set_int("showTouches", v); cfg_save(); ui_toast(v ? "Touch dots ON" : "Touch dots OFF"); break;
    }
    case 4: {
      int v = !cfg_get_int("sound", 1);
      cfg_set_int("sound", v); cfg_save(); ui_toast(v ? "Sound ON" : "Sound OFF"); break;
    }
    case 5: ui_modal("Gamepad", "A confirm, B back, Y micro menu, X quick actions, Home B.Home. D-pad moves focus.", "B = close"); break;
    case 6: {
      FILE *f = fopen(CFG_PATH, "w");
      if (f) { fclose(f); }
      cfg_load(); ui_set_theme("standart"); ui_set_wallpaper("standart");
      ui_toast("Config reset"); break;
    }
    case 7: ui_modal("MaFe OS", "Standalone OS for Raspberry Pi 3B+. Built with Buildroot. No browser, no Raspberry Pi OS.", "B = close"); break;
    default: break;
  }
}
static void set_detail(MRect a)
{
  char b[160];
  snprintf(b, sizeof(b), "Theme: %s  Wallpaper: %s  Scale: %s",
    cfg_get("theme", "standart"), cfg_get("wallpaper", "standart"), cfg_get("scale", "1"));
  fb_text(a.x + 16, a.y + 14, "SETTINGS", 3, theme.accent);
  fb_text(a.x + 16, a.y + 64, b, 1, theme.dim);
  fb_text(a.x + 16, a.y + 92, "Stored in /var/lib/mafeos/config", 1, theme.text);
  fb_text(a.x + 16, a.y + a.h - 60, "A = apply / cycle   B = main menu", 1, theme.accent);
}

/* ══════════════════ STEAM BRIDGE ══════════════════ */
static int steam_count(void) { return 4; }
static MItem *steam_at(int i)
{
  const char *t[] = { "Status", "Workshop download", "Steam Link client", "How it works" };
  const char *s[] = { "Check bridge", "steamcmd +workshop_download_item", "Stream from your PC", "ARM limitations" };
  return mk(i, t[i], t[i], s[i], ">", 0);
}
static void steam_activate(MItem *it)
{
  (void)it;
  if (ui.focus == 3) ui_modal("Steam on ARM",
    "Steam Linux client is x86_64 only. Native Steam games do not run on ARM. "
    "Use Steam Link streaming, or Box86/Box64 experiments. Workshop download works via steamcmd under emulation.", "B = close");
  else launcher_run("mafe-steam-bridge status");
}
static void steam_detail(MRect a)
{
  fb_text(a.x + 16, a.y + 14, "STEAM BRIDGE", 3, theme.accent);
  fb_text(a.x + 16, a.y + 64, "Plugin: /usr/bin/mafe-steam-bridge", 1, theme.text);
  fb_text(a.x + 16, a.y + 92, "Native Steam client: NOT available on ARM", 1, theme.danger);
  fb_text(a.x + 16, a.y + 118, "Workshop: steamcmd via Box86/Box64 (experimental)", 1, theme.dim);
  fb_text(a.x + 16, a.y + a.h - 60, "A = run   B = main menu", 1, theme.accent);
}

/* ══════════════════ ONLINE ══════════════════ */
static int on_count(void) { return 2; }
static MItem *on_at(int i)
{
  if (i == 0) return mk(i, "browser", "Open browser", "If Chromium is installed", ">", 0);
  return mk(i, "info", "About MaFe Online", "Web app - needs browser engine", ">", 0);
}
static void on_activate(MItem *it)
{
  (void)it;
  if (ui.focus == 0) launcher_async(cfg_get("online_cmd", "chromium --no-sandbox --app=file:///usr/share/mafeos/mafe-online.html"));
  else ui_modal("MaFe Online", "MaFe Online 1.2.1 is a web app (Supabase). It is kept in legacy/web-prototype as reference. Add Chromium to Buildroot to use it.", "B = close");
}
static void on_detail(MRect a)
{
  fb_text(a.x + 16, a.y + 14, "MAFE ONLINE", 3, theme.accent);
  fb_text(a.x + 16, a.y + 70, "The original web app is in", 1, theme.text);
  fb_text(a.x + 16, a.y + 94, "legacy/web-prototype/", 1, theme.accent);
  fb_text(a.x + 16, a.y + 130, "Optional: add BR2_PACKAGE_CHROMIUM to the defconfig", 1, theme.dim);
}

/* ══════════════════ РЕЕСТР ══════════════════ */
void apps_init(void)
{
  apps[APP_MAIN] = (MApp){ APP_MAIN, "Main menu", main_count, main_at, main_activate, main_detail, 0, 0, 0 };
  apps[APP_LIBRARY] = (MApp){ APP_LIBRARY, "Library menu", lib_count, lib_at, lib_activate, lib_detail, 0, 0, lib_event };
  apps[APP_FRIENDS] = (MApp){ APP_FRIENDS, "Friends menu", fr_count, fr_at, fr_activate, fr_detail, 0, 0, fr_event };
  apps[APP_MUSIC] = (MApp){ APP_MUSIC, "Music menu", music_count, music_at, music_activate, music_detail, music_enter, music_leave, music_event };
  apps[APP_GAMES] = (MApp){ APP_GAMES, "Games", games_count, games_at, games_activate, games_detail, games_enter, 0, 0 };
  apps[APP_SETTINGS] = (MApp){ APP_SETTINGS, "Settings", set_count, set_at, set_activate, set_detail, 0, 0, 0 };
  apps[APP_STEAM] = (MApp){ APP_STEAM, "Steam bridge", steam_count, steam_at, steam_activate, steam_detail, 0, 0, 0 };
  apps[APP_ONLINE] = (MApp){ APP_ONLINE, "MaFe Online", on_count, on_at, on_activate, on_detail, 0, 0, 0 };
  load_plugins();
}
