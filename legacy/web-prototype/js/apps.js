/* ============================================================
   MaFe OS — приложения
   Main / Library / Friends / Music (3 экрана) / Online / Web /
   Account / Settings. Логика построена по наброскам MaFe OS.
   ============================================================ */
(function (OS) {
  'use strict';

  var S = OS.state;
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function timeStr(sec) {
    sec = Math.max(0, Math.floor(sec));
    return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
  }
  function initCap(s) { return S.settings.language === 'en' ? s : s; }

  var GAMES = [
    { id: 'p1-guide', title: 'MaFe P1 Guide', cat: 'all', icon: '📖', size: '2.4 МБ', desc: 'Инструкция по сборке MaFe Portable 1' },
    { id: 'pixel-quest', title: 'Pixel Quest', cat: 'all', icon: '🕹', size: '1.1 МБ', desc: 'Приключенческая игра в пиксельном стиле' },
    { id: 'space-runner', title: 'Space Runner', cat: 'soon', icon: '🚀', size: '3.8 МБ', desc: 'Скоростной раннер в космосе' },
    { id: 'dungeon-run', title: 'Dungeon Run', cat: 'exclusive', icon: '🗡', size: '5.2 МБ', desc: 'Эксклюзив для MaFe OS' },
    { id: 'mafe-racer', title: 'MaFe Racer', cat: 'soon', icon: '🏎', size: '4.6 МБ', desc: 'Гонки на ретро-машинах' },
    { id: 'retro-jump', title: 'Retro Jump', cat: 'all', icon: '🦘', size: '0.9 МБ', desc: 'Прыжковая аркада' }
  ];
  function gameById(id) { return GAMES.find(function (g) { return g.id === id; }); }

  /* ═══════════════ MAIN MENU ═══════════════ */
  OS.registerApp({
    id: 'main', title: 'Main menu',
    side: function () {
      var tiles = [
        { app: 'music', icon: '🎵', label: 'Music' },
        { app: 'online', icon: '🌐', label: 'MaFe' },
        { app: 'browser', icon: '🧭', label: 'Web' },
        { app: 'library', icon: '📚', label: 'Library' },
        { app: 'friends', icon: '👥', label: 'Friends' },
        { app: 'account', icon: '👤', label: 'Account' },
        { app: 'settings', icon: '⚙', label: 'Settings' },
        { app: '__vhome', icon: '☰', label: 'B.Home' }
      ];
      return '<div class="side-title">Быстрый запуск</div>' +
        '<div class="icon-grid">' + tiles.map(function (t) {
          var act = t.app === '__vhome' ? 'home' : 'nav';
          return '<button class="icon-tile" data-action="' + act + '"' +
            (t.app === '__vhome' ? '' : ' data-app="' + t.app + '"') + '>' +
            '<span class="it-icon">' + t.icon + '</span>' + t.label + '</button>';
        }).join('') + '</div>' +
        '<div class="side-title" style="margin-top:22px">Разделы</div>' +
        '<div class="side-list">' +
        '<button class="side-item" data-action="nav" data-app="library"><span class="si-icon">🎮</span><span class="si-text">Games<small>Две последние игры + Library</small></span></button>' +
        '<button class="side-item" data-action="nav" data-app="friends"><span class="si-icon">👥</span><span class="si-text">Friends<small>Друзья онлайн</small></span></button>' +
        '<button class="side-item" data-action="nav" data-app="music"><span class="si-icon">🧰</span><span class="si-text">Other<small>Music · MaFe Online · Web</small></span></button>' +
        '</div>';
    },
    content: function () {
      var downloaded = S.data.library.downloaded.map(gameById).filter(Boolean).slice(0, 2);
      var onlineFriends = S.data.friends.filter(function (f) { return f.online; }).slice(0, 3);
      return '<div class="page-head"><div><h1>Главное меню</h1>' +
        '<div class="ph-sub">MaFe OS · Raspberry Pi 3B+ · сенсорный экран (5 касаний) + геймпад</div></div></div>' +

        '<div class="headline">🎮 Games</div>' +
        '<div class="grid-2">' + (downloaded.length ? downloaded.map(function (g) {
          return '<div class="card clickable" data-action="launch-game" data-id="' + g.id + '">' +
            '<div class="card-big">' + g.icon + '</div><h3>' + esc(g.title) + '</h3><p>' + esc(g.desc) + '</p></div>';
        }).join('') : '<div class="empty">Нет загруженных игр</div>') + '</div>' +
        '<button class="btn btn-secondary" data-action="nav" data-app="library" style="margin:14px 0 26px">Открыть Library menu →</button>' +

        '<div class="headline">👥 Friends</div>' +
        '<div class="subline">Пользователи с обновлениями, которые сейчас онлайн</div>' +
        '<div class="list">' + (onlineFriends.length ? onlineFriends.map(function (f) {
          return '<div class="list-row"><div class="lr-avatar">' + esc(f.name.charAt(0).toUpperCase()) + '</div>' +
            '<div class="lr-main"><div class="lr-title">' + esc(f.name) + ' <span class="chip green">online</span></div>' +
            '<div class="lr-sub">' + esc(f.status) + '</div></div></div>';
        }).join('') : '<div class="empty">Друзей онлайн нет</div>') + '</div>' +
        '<button class="btn btn-secondary" data-action="nav" data-app="friends" style="margin:14px 0 26px">Открыть Friends menu →</button>' +

        '<div class="headline">🧰 Other</div>' +
        '<div class="grid-2">' +
        '<button class="card clickable" data-action="nav" data-app="music" style="text-align:left"><div class="card-big">🎵</div><h3>Music menu</h3><p>Локальная музыка, плейлисты и плеер</p></button>' +
        '<button class="card clickable" data-action="nav" data-app="online" style="text-align:left"><div class="card-big">🌐</div><h3>MaFe Online</h3><p>Аккаунт, друзья, библиотека игр онлайн</p></button>' +
        '<button class="card clickable" data-action="nav" data-app="browser" style="text-align:left"><div class="card-big">🧭</div><h3>Web Browser</h3><p>Браузер с виртуальной клавиатурой</p></button>' +
        '</div>';
    },
    onAction: function (a, el) {
      if (a === 'launch-game') {
        var g = gameById(el.dataset.id);
        OS.showModal('Запуск игры', '<p>Запуск <b>' + esc(g.title) + '</b>…</p><p class="setup-note">В этой версии ОС каталог игр демонстрационный. Подключите свои игры через Library.</p>',
          [{ label: 'ОК', cls: 'btn-primary', fn: OS.closeOverlays }]);
      }
    },
    microActions: function () {
      return [
        { id: 'lib', icon: '📚', label: 'Library', fn: function () { OS.navigate('library'); } },
        { id: 'music', icon: '🎵', label: 'Музыка', fn: function () { OS.navigate('music'); } }
      ];
    }
  });

  /* ═══════════════ LIBRARY MENU ═══════════════ */
  var libFilters = [
    { id: 'all', icon: '🞼', label: 'Все игры', hint: 'Весь каталог' },
    { id: 'downloaded', icon: '⬇', label: 'Скачанные', hint: 'На устройстве' },
    { id: 'fav', icon: '⭐', label: 'Избранные', hint: 'Удалить из избранного' },
    { id: 'wish', icon: '📄', label: 'Желаемое', hint: 'Список желаемого' }
  ];
  OS.registerApp({
    id: 'library', title: 'Library menu',
    side: function () {
      return '<div class="side-title">Разделы</div><div class="side-list">' +
        libFilters.map(function (f) {
          return '<button class="side-item' + ((S.currentSub || 'all') === f.id ? ' active' : '') +
            '" data-action="lib-filter" data-filter="' + f.id + '"><span class="si-icon">' + f.icon + '</span>' +
            '<span class="si-text">' + f.label + '<small>' + f.hint + '</small></span></button>';
        }).join('') + '</div>';
    },
    content: function () {
      var filter = S.currentSub || 'all';
      var key = ({ wish: 'wishlist', fav: 'favorites', downloaded: 'downloaded' })[filter];
      var ids = filter === 'all' ? null : (S.data.library[key] || []);
      var games = filter === 'all' ? GAMES : ids.map(gameById).filter(Boolean);
      var title = (libFilters.find(function (f) { return f.id === filter; }) || {}).label || 'Все игры';
      return '<div class="page-head"><div><h1>' + title + '</h1><div class="ph-sub">Библиотека игр MaFe OS</div></div>' +
        '<div class="ph-actions"><button class="btn btn-secondary btn-sm" data-action="nav" data-app="online">🌐 MaFe Online</button></div></div>' +
        (games.length ? '<div class="list">' + games.map(function (g) {
          var fav = S.data.library.favorites.indexOf(g.id) !== -1;
          var down = S.data.library.downloaded.indexOf(g.id) !== -1;
          var wish = S.data.library.wishlist.indexOf(g.id) !== -1;
          return '<div class="list-row"><div class="lr-avatar">' + g.icon + '</div>' +
            '<div class="lr-main"><div class="lr-title">' + esc(g.title) + '</div>' +
            '<div class="lr-sub">' + esc(g.desc) + ' · ' + g.size + '</div></div>' +
            '<div class="lr-actions">' +
            '<button class="icon-btn" data-action="lib-info" data-id="' + g.id + '" title="Информация">📄</button>' +
            '<button class="icon-btn' + (fav ? ' on' : '') + '" data-action="lib-fav" data-id="' + g.id + '" title="Избранное">' + (fav ? '⭐' : '☆') + '</button>' +
            (down ? '<button class="icon-btn" data-action="lib-play" data-id="' + g.id + '" title="Запустить">▶</button>' :
              '<button class="icon-btn" data-action="lib-download" data-id="' + g.id + '" title="Скачать">⬇</button>') +
            '<button class="icon-btn" data-action="lib-wish" data-id="' + g.id + '" title="Желаемое">' + (wish ? '💚' : '🤍') + '</button>' +
            (down ? '<button class="icon-btn danger" data-action="lib-remove" data-id="' + g.id + '" title="Удалить">🗑</button>' : '') +
            '</div></div>';
        }).join('') + '</div>' : '<div class="empty"><div class="em-icon">📚</div>Здесь пока пусто</div>');
    },
    onAction: function (a, el) {
      var id = el.dataset.id, L = S.data.library;
      if (a === 'lib-filter') { S.currentSub = el.dataset.filter; OS.refresh(); return; }
      if (a === 'lib-fav') {
        var i = L.favorites.indexOf(id);
        if (i === -1) L.favorites.push(id); else L.favorites.splice(i, 1);
        OS.toast(i === -1 ? 'Добавлено в избранное' : 'Удалено из избранного');
      }
      if (a === 'lib-wish') {
        var j = L.wishlist.indexOf(id);
        if (j === -1) L.wishlist.push(id); else L.wishlist.splice(j, 1);
        OS.toast(j === -1 ? 'Добавлено в желаемое' : 'Удалено из желаемого');
      }
      if (a === 'lib-download') {
        if (L.downloaded.indexOf(id) === -1) L.downloaded.push(id);
        L.wishlist = L.wishlist.filter(function (x) { return x !== id; });
        OS.toast('Игра загружена: ' + (gameById(id) || {}).title);
      }
      if (a === 'lib-remove') {
        ['downloaded', 'favorites', 'wishlist'].forEach(function (k) {
          L[k] = L[k].filter(function (x) { return x !== id; });
        });
        OS.toast('Игра удалена из библиотеки');
      }
      if (a === 'lib-play') OS.toast('Запуск ' + (gameById(id) || {}).title + '…');
      if (a === 'lib-info') {
        var g = gameById(id) || {};
        OS.showModal(g.title, '<p>' + esc(g.desc) + '</p><p class="setup-note">Размер: ' + g.size + ' · Категория: ' + esc(g.cat) + '</p>',
          [{ label: 'Закрыть', cls: 'btn-ghost', fn: OS.closeOverlays }]);
      }
      OS.saveData();
      OS.refresh();
    },
    microActions: function () {
      return libFilters.map(function (f) {
        return { id: f.id, icon: f.icon, label: f.label, fn: function () { S.currentSub = f.id; OS.refresh(); } };
      });
    }
  });

  /* ═══════════════ FRIENDS MENU ═══════════════ */
  var friendFilters = [
    { id: 'favfriends', icon: '⭐', label: 'Избранные друзья' },
    { id: 'all', icon: '👥', label: 'Все друзья' },
    { id: 'requests', icon: '✉', label: 'Заявки' },
    { id: 'search', icon: '🔍', label: 'Новые пользователи' }
  ];
  var mockUsers = [
    { id: 'u4', name: 'AlexGamer', online: true, status: 'Играю в Pixel Quest' },
    { id: 'u5', name: 'Luna', online: false, status: 'Недавно в сети' },
    { id: 'u6', name: 'MaFeDev', online: true, status: 'Разработчик' }
  ];
  OS.registerApp({
    id: 'friends', title: 'Friends menu',
    side: function () {
      return '<div class="side-title">Разделы</div><div class="side-list">' +
        friendFilters.map(function (f) {
          return '<button class="side-item' + ((S.currentSub || 'all') === f.id ? ' active' : '') +
            '" data-action="friend-filter" data-filter="' + f.id + '"><span class="si-icon">' + f.icon + '</span>' +
            '<span class="si-text">' + f.label + '</span></button>';
        }).join('') + '</div>' +
        '<div class="side-title" style="margin-top:20px">Статус</div>' +
        '<div class="side-list"><div class="side-item"><span class="si-icon">🟢</span><span class="si-text">' +
        S.data.friends.filter(function (f) { return f.online; }).length + ' онлайн<small>из ' + S.data.friends.length + ' друзей</small></span></div></div>';
    },
    content: function () {
      var filter = S.currentSub || 'all';
      var head = '<div class="page-head"><div><h1>Друзья</h1><div class="ph-sub">Социальный раздел MaFe OS</div></div>' +
        '<div class="ph-actions"><button class="btn btn-secondary btn-sm" data-action="nav" data-app="online">🌐 Онлайн-аккаунт</button></div></div>';
      if (filter === 'requests') {
        return head + '<div class="headline">Заявки в друзья</div>' +
          (S.data.requests.length ? '<div class="list">' + S.data.requests.map(function (r) {
            return '<div class="list-row"><div class="lr-avatar">' + esc(r.name.charAt(0).toUpperCase()) + '</div>' +
              '<div class="lr-main"><div class="lr-title">' + esc(r.name) + '</div><div class="lr-sub">Хочет добавиться в друзья</div></div>' +
              '<div class="lr-actions"><button class="icon-btn" data-action="friend-accept" data-id="' + r.id + '" title="Принять">✓</button>' +
              '<button class="icon-btn danger" data-action="friend-reject" data-id="' + r.id + '" title="Отклонить">✕</button></div></div>';
          }).join('') + '</div>' : '<div class="empty"><div class="em-icon">✉</div>Заявок нет</div>');
      }
      if (filter === 'search') {
        return head + '<div class="headline">Новые пользователи</div>' +
          '<div class="browser-bar"><input id="friend-search" class="input" placeholder="Никнейм игрока" />' +
          '<button class="btn btn-primary" data-action="friend-search">🔍 Найти</button>' +
          '<button class="btn btn-secondary" data-action="friend-keyboard" title="Клавиатура (Y)">⌨</button></div>' +
          '<div id="friend-search-results" class="list">' + mockUsers.map(function (u) {
            return '<div class="list-row"><div class="lr-avatar">' + esc(u.name.charAt(0).toUpperCase()) + '</div>' +
              '<div class="lr-main"><div class="lr-title">' + esc(u.name) + '</div><div class="lr-sub">' + esc(u.status) + '</div></div>' +
              '<div class="lr-actions"><button class="icon-btn" data-action="friend-add" data-id="' + u.id + '" title="Отправить запрос">✉</button></div></div>';
          }).join('') + '</div>';
      }
      var list = filter === 'favfriends' ? S.data.friends.filter(function (f) { return S.data.favoritesFriends.indexOf(f.id) !== -1; }) : S.data.friends;
      return head + '<div class="headline">' + (filter === 'favfriends' ? 'Избранные друзья' : 'Все друзья') + '</div>' +
        (list.length ? '<div class="list">' + list.map(function (f) {
          var fav = S.data.favoritesFriends.indexOf(f.id) !== -1;
          return '<div class="list-row"><div class="lr-avatar">' + esc(f.name.charAt(0).toUpperCase()) + '</div>' +
            '<div class="lr-main"><div class="lr-title">' + esc(f.name) + ' ' +
            (f.online ? '<span class="chip green">online</span>' : '<span class="chip">offline</span>') + '</div>' +
            '<div class="lr-sub">' + esc(f.status) + '</div></div>' +
            '<div class="lr-actions">' +
            '<button class="icon-btn" data-action="friend-chat" data-id="' + f.id + '" title="Написать">💬</button>' +
            (filter === 'all' ? '<button class="icon-btn" data-action="friend-edit" data-id="' + f.id + '" title="Редактировать">✉</button>' :
              '<button class="icon-btn" data-action="friend-unfav" data-id="' + f.id + '" title="Убрать из избранного">' + (fav ? '⭐' : '☆') + '</button>') +
            '<button class="icon-btn danger" data-action="friend-remove" data-id="' + f.id + '" title="Удалить">✕</button>' +
            '</div></div>';
        }).join('') + '</div>' : '<div class="empty"><div class="em-icon">⭐</div>Нет избранных друзей</div>');
    },
    onAction: function (a, el) {
      var D = S.data, id = el.dataset.id;
      if (a === 'friend-filter') { S.currentSub = el.dataset.filter; OS.refresh(); return; }
      if (a === 'friend-accept') {
        var req = D.requests.find(function (r) { return r.id === id; });
        if (req) { D.friends.push({ id: req.id, name: req.name, online: req.online, status: 'Онлайн', fav: false }); D.requests = D.requests.filter(function (r) { return r.id !== id; }); }
        OS.toast('Заявка принята');
      }
      if (a === 'friend-reject') { D.requests = D.requests.filter(function (r) { return r.id !== id; }); OS.toast('Заявка отклонена'); }
      if (a === 'friend-remove') { D.friends = D.friends.filter(function (f) { return f.id !== id; }); D.favoritesFriends = D.favoritesFriends.filter(function (x) { return x !== id; }); OS.toast('Друг удалён'); }
      if (a === 'friend-unfav') { D.favoritesFriends = D.favoritesFriends.filter(function (x) { return x !== id; }); OS.toast('Убрано из избранного'); }
      if (a === 'friend-chat') OS.toast('Чат с ' + ((D.friends.find(function (f) { return f.id === id; }) || {}).name || 'другом') + ' — скоро');
      if (a === 'friend-edit') OS.toast('Редактирование друга — скоро');
      if (a === 'friend-add') OS.toast('Запрос отправлен');
      if (a === 'friend-keyboard') {
        OS.keyboard.open(document.getElementById('friend-search'), 'Поиск игрока');
      }
      if (a === 'friend-search') {
        var q = (document.getElementById('friend-search') || {}).value || '';
        var results = mockUsers.filter(function (u) { return u.name.toLowerCase().indexOf(q.toLowerCase()) !== -1; });
        document.getElementById('friend-search-results').innerHTML = results.length ? results.map(function (u) {
          return '<div class="list-row"><div class="lr-avatar">' + esc(u.name.charAt(0).toUpperCase()) + '</div>' +
            '<div class="lr-main"><div class="lr-title">' + esc(u.name) + '</div><div class="lr-sub">' + esc(u.status) + '</div></div>' +
            '<div class="lr-actions"><button class="icon-btn" data-action="friend-add" data-id="' + u.id + '">✉</button></div></div>';
        }).join('') : '<div class="empty">Ничего не найдено</div>';
      }
      OS.saveData();
      OS.refresh();
    },
    onGamepad: function (key) { if (key === 'y') OS.keyboard.open(document.getElementById('friend-search'), 'Поиск игрока'); },
    microActions: function () {
      return friendFilters.map(function (f) {
        return { id: f.id, icon: f.icon, label: f.label, fn: function () { S.currentSub = f.id; OS.refresh(); } };
      });
    }
  });

  /* ═══════════════ MUSIC MENU ═══════════════ */
  var m = S.data.music;
  var playerTimer = null;

  function currentTrack() { return m.tracks[m.current] || m.tracks[0]; }

  function startTimer() {
    if (playerTimer) clearInterval(playerTimer);
    playerTimer = setInterval(function () {
      if (!m.playing) return;
      var t = currentTrack();
      m.position++;
      if (t && m.position >= t.duration) nextTrack();
      updatePlayerUI();
    }, 1000);
  }

  function updatePlayerUI() {
    var t = currentTrack();
    if (!t) return;
    var seek = document.getElementById('player-seek');
    var cur = document.getElementById('player-cur');
    var dur = document.getElementById('player-dur');
    if (seek) { seek.value = m.position; seek.max = t.duration; }
    if (cur) cur.textContent = timeStr(m.position);
    if (dur) dur.textContent = timeStr(t.duration);
    var play = document.getElementById('player-play');
    if (play) play.textContent = m.playing ? '⏸' : '▶';
    var rep = document.getElementById('player-repeat');
    if (rep) rep.classList.toggle('on', m.repeat);
  }

  function nextTrack() {
    m.current = (m.current + 1) % m.tracks.length;
    m.position = 0; m.playing = true;
    OS.refresh(); updatePlayerUI();
  }
  function prevTrack() {
    m.current = (m.current - 1 + m.tracks.length) % m.tracks.length;
    m.position = 0; OS.refresh(); updatePlayerUI();
  }

  OS.registerApp({
    id: 'music', title: 'Music menu', gamepadDpad: true,
    side: function () {
      var items = [
        { sub: 'genres', icon: '🎵', label: 'Музыка', hint: 'Выбор раздела' },
        { sub: 'playlist', icon: '📀', label: 'Песни', hint: 'Список треков' },
        { sub: 'player', icon: '▶️', label: 'Плеер', hint: 'Управление' }
      ];
      return '<div class="side-title">Разделы</div><div class="side-list">' +
        items.map(function (i) {
          var active = (S.currentSub || 'genres') === i.sub;
          return '<button class="side-item' + (active ? ' active' : '') + '" data-action="music-nav" data-sub="' + i.sub + '">' +
            '<span class="si-icon">' + i.icon + '</span><span class="si-text">' + i.label + '<small>' + i.hint + '</small></span></button>';
        }).join('') + '</div>' +
        '<div class="side-title" style="margin-top:20px">Очередь</div>' +
        '<div class="side-list"><div class="side-item"><span class="si-icon">🔁</span><span class="si-text">' +
        m.tracks.length + ' треков<small>' + (m.playing ? 'Играет: ' + currentTrack().title : 'Пауза') + '</small></span></div></div>';
    },
    content: function () {
      var sub = S.currentSub || 'genres';
      if (sub === 'genres') {
        return '<div class="page-head"><div><h1>Music menu</h1><div class="ph-sub">Выберите источник музыки</div></div></div>' +
          '<div class="grid-2">' + m.genres.map(function (g) {
            return '<button class="card clickable" data-action="music-genre" data-genre="' + g.id + '" style="text-align:left">' +
              '<div class="card-big">' + g.icon + '</div><h3>' + g.title + '</h3><p>' + g.sub + '</p></button>';
          }).join('') + '</div>';
      }
      if (sub === 'playlist') {
        var genre = S.params.genre || 'all';
        var tracks = genre === 'all' ? m.tracks : m.tracks.filter(function (t) { return t.genre === genre; });
        var gname = (m.genres.find(function (g) { return g.id === genre; }) || {}).title || 'Все песни';
        return '<div class="page-head"><div><h1>' + esc(gname) + '</h1><div class="ph-sub">' + tracks.length + ' треков</div></div>' +
          '<div class="ph-actions"><button class="btn btn-secondary btn-sm" data-action="music-nav" data-sub="genres">← Жанры</button></div></div>' +
          (tracks.length ? '<div class="list">' + tracks.map(function (t) {
            var idx = m.tracks.indexOf(t);
            return '<div class="list-row"><div class="lr-avatar">' + (idx === m.current && m.playing ? '▶' : '🎵') + '</div>' +
              '<div class="lr-main"><div class="lr-title">' + esc(t.title) + '</div><div class="lr-sub">' + esc(t.artist) + ' · ' + timeStr(t.duration) + '</div></div>' +
              '<div class="lr-actions"><button class="icon-btn" data-action="music-play-track" data-index="' + idx + '">▶</button></div></div>';
          }).join('') + '</div>' : '<div class="empty">В этом разделе нет треков</div>');
      }
      var t = currentTrack();
      return '<div class="player">' +
        '<div class="page-head"><div><h1>Плеер</h1><div class="ph-sub">D-pad: треки и перемотка · A: пауза · X: повтор · B: назад</div></div>' +
        '<div class="ph-actions"><button class="btn btn-secondary btn-sm" data-action="music-nav" data-sub="playlist">📀 Список</button></div></div>' +
        '<div class="player-art">🎵</div>' +
        '<div class="player-meta"><h2>' + esc(t.title) + '</h2><p>' + esc(t.artist) + '</p></div>' +
        '<div class="seek"><time id="player-cur">' + timeStr(m.position) + '</time>' +
        '<input type="range" id="player-seek" min="0" max="' + t.duration + '" value="' + m.position + '" />' +
        '<time id="player-dur">' + timeStr(t.duration) + '</time></div>' +
        '<div class="player-controls">' +
        '<button class="pc" data-action="music-repeat" id="player-repeat" title="Повтор (X)">🔁</button>' +
        '<button class="pc" data-action="music-prev" title="Предыдущий трек">⏮</button>' +
        '<button class="pc" data-action="music-back10" title="10 сек назад">↩<small style="font-size:11px">10</small></button>' +
        '<button class="pc-main" data-action="music-playpause" id="player-play">' + (m.playing ? '⏸' : '▶') + '</button>' +
        '<button class="pc" data-action="music-fwd10" title="10 сек вперёд">↪<small style="font-size:11px">10</small></button>' +
        '<button class="pc" data-action="music-next" title="Следующий трек">⏭</button>' +
        '<button class="pc" data-action="music-nav" data-sub="playlist" title="Очередь">📀</button>' +
        '</div></div>';
    },
    onEnter: function () { startTimer(); },
    onBackFromSub: function (prev) {
      // B: плеер → список → жанры → главное меню
      if (prev === 'player') { S.currentSub = 'playlist'; OS.refresh(); }
      else if (prev === 'playlist') { S.currentSub = 'genres'; OS.refresh(); }
      else OS.navigate('main');
    },
    mount: function (root) {
      var seek = root.querySelector('#player-seek');
      if (seek) seek.addEventListener('input', function () { m.position = +seek.value; updatePlayerUI(); });
    },
    onAction: function (a, el) {
      if (a === 'music-nav') { S.currentSub = el.dataset.sub; OS.refresh(); return; }
      if (a === 'music-genre') { S.currentSub = 'playlist'; S.params = { genre: el.dataset.genre }; OS.refresh(); return; }
      if (a === 'music-play-track') { m.current = +el.dataset.index; m.position = 0; m.playing = true; S.currentSub = 'player'; OS.refresh(); return; }
      if (a === 'music-playpause') { m.playing = !m.playing; updatePlayerUI(); return; }
      if (a === 'music-prev') { prevTrack(); return; }
      if (a === 'music-next') { nextTrack(); return; }
      if (a === 'music-back10') { m.position = Math.max(0, m.position - 10); updatePlayerUI(); return; }
      if (a === 'music-fwd10') { m.position = Math.min(currentTrack().duration, m.position + 10); updatePlayerUI(); return; }
      if (a === 'music-repeat') { m.repeat = !m.repeat; OS.toast(m.repeat ? 'Повтор включён' : 'Повтор выключен'); updatePlayerUI(); return; }
      OS.saveData();
    },
    onGamepad: function (key) {
      var sub = S.currentSub || 'genres';
      if (sub === 'player') {
        if (key === 'up') prevTrack();
        else if (key === 'down') nextTrack();
        else if (key === 'left') { m.position = Math.max(0, m.position - 10); updatePlayerUI(); }
        else if (key === 'right') { m.position = Math.min(currentTrack().duration, m.position + 10); updatePlayerUI(); }
        else if (key === 'a') { m.playing = !m.playing; updatePlayerUI(); }
        else if (key === 'x') { m.repeat = !m.repeat; updatePlayerUI(); }
      } else if (sub === 'playlist' && (key === 'left' || key === 'right')) {
        S.currentSub = 'genres'; OS.refresh();
      }
    },
    microActions: function () {
      return [
        { id: 'play', icon: m.playing ? '⏸' : '▶', label: m.playing ? 'Пауза' : 'Играть', fn: function () { m.playing = !m.playing; updatePlayerUI(); } },
        { id: 'next', icon: '⏭', label: 'Следующий трек', fn: nextTrack },
        { id: 'list', icon: '📀', label: 'Список треков', fn: function () { S.currentSub = 'playlist'; OS.refresh(); } }
      ];
    }
  });

  /* ═══════════════ MAFE ONLINE ═══════════════ */
  OS.registerApp({
    id: 'online', title: 'MaFe Online',
    side: function () {
      return '<div class="side-title">Строка состояния</div><div class="side-list">' +
        '<div class="side-item"><span class="si-icon">🌐</span><span class="si-text">Онлайн<small>Аккаунт · друзья · библиотека</small></span></div>' +
        '</div><div class="side-title" style="margin-top:20px">Разделы (геймпад)</div><div class="side-list">' +
        ['В аккаунт', 'Друзья', 'Группа', 'Музыка'].map(function (x, i) {
          return '<div class="side-item"><span class="si-icon">' + ['👤', '✉', '🌐', '♪'][i] + '</span><span class="si-text">' + x + '</span></div>';
        }).join('') + '</div>' +
        '<button class="btn btn-secondary" data-action="online-reload" style="margin-top:18px;width:100%">⟳ Обновить</button>' +
        '<button class="btn btn-secondary" data-action="online-external" style="margin-top:8px;width:100%">↗ Новое окно</button>';
    },
    content: function () {
      return '<div class="page-head"><div><h1>MaFe Online</h1><div class="ph-sub">Встроенная веб-версия · входа в аккаунт не требуется для гостя</div></div></div>' +
        '<iframe id="online-frame" class="app-frame" src="apps/mafe-online.html" title="MaFe Online"></iframe>';
    },
    onAction: function (a) {
      var f = document.getElementById('online-frame');
      if (a === 'online-reload' && f) { f.src = f.src; OS.toast('MaFe Online обновлён'); }
      if (a === 'online-external') window.open('apps/mafe-online.html', '_blank');
    },
    microActions: function () {
      return [
        { id: 'reload', icon: '⟳', label: 'Обновить', fn: function () { var f = document.getElementById('online-frame'); if (f) f.src = f.src; } },
        { id: 'ext', icon: '↗', label: 'В новом окне', fn: function () { window.open('apps/mafe-online.html', '_blank'); } }
      ];
    }
  });

  /* ═══════════════ WEB BROWSER ═══════════════ */
  OS.registerApp({
    id: 'browser', title: 'Web browser',
    side: function () {
      var hist = S.data.browser.history.slice(-6).reverse();
      return '<div class="side-title">История</div><div class="side-list">' +
        (hist.length ? hist.map(function (u) {
          return '<button class="side-item" data-action="browser-history" data-url="' + esc(u) + '"><span class="si-icon">🕘</span>' +
            '<span class="si-text">' + esc(u.replace(/^https?:\/\//, '').slice(0, 26)) + '</span></button>';
        }).join('') : '<div class="side-item"><span class="si-icon">🕘</span><span class="si-text">Пусто</span></div>') + '</div>' +
        '<div class="side-title" style="margin-top:20px">Управление</div>' +
        '<div class="side-list"><div class="side-item"><span class="si-icon">L</span><span class="si-text">Стик<small>Перемещение</small></span></div>' +
        '<div class="side-item"><span class="si-icon">Y</span><span class="si-text">Клавиатура<small>Ввод запроса</small></span></div>' +
        '<div class="side-item"><span class="si-icon">X</span><span class="si-text">Действия<small>Новый запрос, журнал</small></span></div></div>';
    },
    content: function () {
      var url = S.data.browser.current || S.data.browser.home;
      return '<div class="page-head"><div><h1>Web browser</h1><div class="ph-sub">Ввод: клавиатура (Y) · B — назад</div></div></div>' +
        '<div class="browser-bar"><input id="browser-url" class="input" value="' + esc(url) + '" placeholder="https://..." />' +
        '<button class="btn btn-primary" data-action="browser-go">→</button>' +
        '<button class="btn btn-secondary" data-action="browser-keyboard" title="Клавиатура (Y)">⌨</button>' +
        '<button class="btn btn-secondary" data-action="browser-external" title="Открыть внешним браузером">↗</button></div>' +
        '<div class="browser-quick">' + S.data.browser.quick.map(function (q) {
          return '<button data-action="browser-quick" data-url="' + esc(q.url) + '">' + esc(q.label) + '</button>';
        }).join('') + '</div>' +
        '<iframe id="browser-frame" class="app-frame" src="' + esc(url) + '" title="Web browser"></iframe>' +
        '<p class="setup-note">Если сайт запрещает встраивание (X-Frame-Options), откройте его кнопкой ↗ во внешнем браузере.</p>';
    },
    onAction: function (a, el) {
      var url = '';
      if (a === 'browser-go') url = (document.getElementById('browser-url') || {}).value || '';
      if (a === 'browser-quick' || a === 'browser-history') url = el.dataset.url;
      if (url) {
        if (!/^https?:\/\//.test(url) && url.indexOf('apps/') !== 0) url = 'https://' + url;
        S.data.browser.current = url;
        S.data.browser.history.push(url);
        if (S.data.browser.history.length > 20) S.data.browser.history.shift();
        OS.saveData(); OS.refresh();
        OS.toast('Переход: ' + url);
      }
      if (a === 'browser-keyboard') OS.keyboard.open(document.getElementById('browser-url'), 'Адрес сайта');
      if (a === 'browser-external') window.open(S.data.browser.current || S.data.browser.home, '_blank');
    },
    onGamepad: function (key) { if (key === 'y') OS.keyboard.open(document.getElementById('browser-url'), 'Адрес сайта'); },
    microActions: function () {
      return [
        { id: 'kb', icon: '⌨', label: 'Ввести адрес', fn: function () { OS.keyboard.open(document.getElementById('browser-url'), 'Адрес сайта'); } },
        { id: 'new', icon: '🆕', label: 'Новый запрос', fn: function () { var i = document.getElementById('browser-url'); if (i) { i.value = ''; i.focus(); } } },
        { id: 'ext', icon: '↗', label: 'Внешний браузер', fn: function () { window.open(S.data.browser.current || S.data.browser.home, '_blank'); } }
      ];
    }
  });

  /* ═══════════════ ACCOUNT ═══════════════ */
  OS.registerApp({
    id: 'account', title: 'Account',
    side: function () {
      return '<div class="side-title">Аккаунт</div><div class="side-list">' +
        '<button class="side-item" data-action="nav" data-app="online"><span class="si-icon">🔑</span><span class="si-text">Войти / Регистрация</span></button>' +
        '<button class="side-item" data-action="nav" data-app="friends"><span class="si-icon">👥</span><span class="si-text">Друзья</span></button>' +
        '<button class="side-item" data-action="nav" data-app="library"><span class="si-icon">📚</span><span class="si-text">Моя библиотека</span></button>' +
        '</div>';
    },
    content: function () {
      return '<div class="page-head"><div><h1>Аккаунт</h1><div class="ph-sub">Профиль MaFe Online на этом устройстве</div></div></div>' +
        '<div class="card"><div class="profile-row" style="display:flex;gap:16px;align-items:center">' +
        '<div class="lr-avatar" style="width:72px;height:72px;font-size:28px">?</div><div><h3>Гость</h3>' +
        '<p>Войдите в MaFe Online, чтобы синхронизировать друзей и библиотеку.</p></div></div>' +
        '<div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap">' +
        '<button class="btn btn-primary" data-action="nav" data-app="online">Войти в MaFe Online</button>' +
        '<button class="btn btn-secondary" data-action="nav" data-app="settings">Настройки</button></div></div>' +
        '<div class="card" style="margin-top:14px"><h3>Локальные данные</h3>' +
        '<p>Игр в библиотеке: ' + S.data.library.downloaded.length + ' · Друзей: ' + S.data.friends.length + '</p></div>';
    }
  });

  /* ═══════════════ SETTINGS ═══════════════ */
  var themes = [
    { id: 'standart', label: 'Standart' }, { id: 'light', label: 'Light' },
    { id: 'draw1', label: 'Draw 1' }, { id: 'draw2', label: 'Draw 2' }, { id: 'minimal', label: 'Minimal' }
  ];
  var wallpapers = [
    { id: 'standart', label: 'Standart' }, { id: 'draw1', label: 'Draw 1' },
    { id: 'draw2', label: 'Draw 2' }, { id: 'minimal', label: 'Minimal' },
    { id: 'lost_in_space', label: 'Lost in Space' }, { id: 'efht', label: 'EFHT' }
  ];
  OS.registerApp({
    id: 'settings', title: 'Settings',
    side: function () {
      return '<div class="side-title">Настройки</div><div class="side-list">' +
        '<button class="side-item active"><span class="si-icon">🎨</span><span class="si-text">Внешний вид</span></button>' +
        '<button class="side-item" data-action="set-scroll" data-target="sec-controls"><span class="si-icon">🎮</span><span class="si-text">Управление</span></button>' +
        '<button class="side-item" data-action="set-scroll" data-target="sec-system"><span class="si-icon">⚙</span><span class="si-text">Система</span></button>' +
        '</div>';
    },
    content: function () {
      var st = S.settings;
      return '<div class="page-head"><div><h1>Настройки</h1><div class="ph-sub">Per-device · сохраняется автоматически</div></div></div>' +
        '<section class="card" id="sec-view"><h3>🎨 Внешний вид</h3>' +
        '<label class="field-label">Тема</label><div class="tabs">' + themes.map(function (t) {
          return '<button class="tab' + (st.theme === t.id ? ' active' : '') + '" data-action="set-theme" data-value="' + t.id + '">' + t.label + '</button>';
        }).join('') + '</div>' +
        '<label class="field-label">Заставка</label><div class="wallpaper-grid">' + wallpapers.map(function (w) {
          return '<button class="wp-item wp-' + w.id + (st.wallpaper === w.id ? ' active' : '') + '" data-action="set-wallpaper" data-value="' + w.id + '">' + w.label + '</button>';
        }).join('') + '</div>' +
        '<label class="field-label">Масштаб интерфейса</label><div class="tabs">' + [0.9, 1, 1.1, 1.2].map(function (v) {
          return '<button class="tab' + (st.scale === v ? ' active' : '') + '" data-action="set-scale" data-value="' + v + '">' + v + '×</button>';
        }).join('') + '</div></section>' +

        '<section class="card" id="sec-controls" style="margin-top:14px"><h3>🎮 Управление</h3>' +
        '<div class="tabs">' +
        '<button class="tab' + (st.showTouches ? ' active' : '') + '" data-action="set-toggle" data-key="showTouches">Точки касаний</button>' +
        '<button class="tab' + (st.touchGestures ? ' active' : '') + '" data-action="set-toggle" data-key="touchGestures">Жесты пальцами</button>' +
        '<button class="tab' + (st.sound ? ' active' : '') + '" data-action="set-toggle" data-key="sound">Звук</button>' +
        '</div><p class="setup-note">Жесты: 2 пальца — назад, 3 — B.Home, 4 — микро-меню, 5 — главное меню.</p>' +
        '<label class="field-label">Язык</label><div class="tabs">' +
        '<button class="tab' + (st.language === 'ru' ? ' active' : '') + '" data-action="set-lang" data-value="ru">Русский</button>' +
        '<button class="tab' + (st.language === 'en' ? ' active' : '') + '" data-action="set-lang" data-value="en">English</button></div></section>' +

        '<section class="card" id="sec-system" style="margin-top:14px"><h3>⚙ Система</h3>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
        '<button class="btn btn-secondary" data-action="rerun-setup">Повторить настройку</button>' +
        '<button class="btn btn-secondary" data-action="about">О системе</button>' +
        '<button class="btn btn-danger" data-action="reset-all">Сбросить всё</button></div>' +
        '<p class="setup-note">MaFe OS 1.0 · Raspberry Pi 3B+ · 7" touch (5 multitouch) · Gamepad API</p></section>';
    },
    mount: function (root) {
      root.querySelectorAll('[data-action="set-scroll"]').forEach(function (b) {
        b.addEventListener('click', function () {
          var t = root.querySelector('#' + b.dataset.target);
          if (t) t.scrollIntoView({ block: 'start' });
        });
      });
    },
    onAction: function (a, el) {
      var v = el.dataset.value;
      if (a === 'set-theme') OS.setSetting('theme', v);
      if (a === 'set-wallpaper') OS.setSetting('wallpaper', v);
      if (a === 'set-scale') OS.setSetting('scale', +v);
      if (a === 'set-lang') OS.setSetting('language', v);
      if (a === 'set-toggle') OS.setSetting(el.dataset.key, !S.settings[el.dataset.key]);
      if (a === 'rerun-setup') { OS.storage.set('setupDone', false); location.reload(); }
      if (a === 'about') OS.showModal('О системе', '<p>MaFe OS 1.0 — оболочка для Raspberry Pi 3B+.</p>' +
        '<p class="setup-note">5 одновременных касаний · геймпад · встроенный MaFe Online · виртуальная QWERTY-клавиатура · темы и заставки из набросков.</p>',
        [{ label: 'ОК', cls: 'btn-primary', fn: OS.closeOverlays }]);
      if (a === 'reset-all') {
        OS.showModal('Сбросить всё?', '<p>Настройки и локальные данные будут удалены, после чего запустится первоначальная настройка.</p>', [
          { label: 'Отмена', cls: 'btn-ghost', fn: OS.closeOverlays },
          { label: 'Сбросить', cls: 'btn-danger', fn: function () {
            Object.keys(localStorage).filter(function (k) { return k.indexOf('mafeos.') === 0; }).forEach(function (k) { localStorage.removeItem(k); });
            location.reload();
          } }
        ]);
      }
      OS.refresh();
    }
  });

  OS.appsData = { GAMES: GAMES, gameById: gameById, esc: esc, timeStr: timeStr };
})(window.MaFeOS);
