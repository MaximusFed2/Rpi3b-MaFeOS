/* ============================================================
   MaFe OS — ядро
   Реестр приложений, навигация, состояние, темы, системные меню.
   ============================================================ */
window.MaFeOS = window.MaFeOS || {};

(function (OS) {
  'use strict';

  var PREFIX = 'mafeos.';
  var apps = {};
  var listeners = {};
  var saveTimer = null;

  /* ── Хранилище ───────────────────────────────────────────── */
  var storage = {
    get: function (key, fallback) {
      try {
        var raw = localStorage.getItem(PREFIX + key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set: function (key, value) {
      try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch (e) {}
    },
    remove: function (key) {
      try { localStorage.removeItem(PREFIX + key); } catch (e) {}
    }
  };

  /* ── Состояние по умолчанию ──────────────────────────────── */
  var defaultSettings = {
    theme: 'standart',
    wallpaper: 'standart',
    scale: 1,
    showTouches: true,
    sound: true,
    language: 'ru',
    touchGestures: true
  };

  var defaultData = {
    library: {
      downloaded: ['p1-guide', 'pixel-quest'],
      favorites: ['p1-guide'],
      wishlist: ['space-runner']
    },
    friends: [
      { id: 'u1', name: 'MaFeFan', online: true, status: 'Загружаю Pixel Quest', fav: true },
      { id: 'u2', name: 'Kira', online: true, status: 'Онлайн', fav: false },
      { id: 'u3', name: 'Рома', online: false, status: 'Был(а) недавно', fav: false }
    ],
    requests: [
      { id: 'r1', name: 'NewPlayer', online: true }
    ],
    blocked: [],
    favoritesFriends: ['u1'],
    music: {
      genres: [
        { id: 'local', icon: '💾', title: 'Local music', sub: 'Музыка на устройстве' },
        { id: 'steam', icon: '🎵', title: 'Steam music', sub: 'Купленные саундтреки' },
        { id: 'mafe', icon: '🌐', title: 'MaFe music', sub: 'Онлайн-проигрывание' },
        { id: 'web', icon: '📻', title: 'Web music', sub: 'Подборка из интернета' }
      ],
      tracks: [
        { id: 't1', title: 'Start Up', artist: 'MaFe Sound', duration: 132, genre: 'local' },
        { id: 't2', title: 'Neon Drive', artist: 'Synth Lab', duration: 184, genre: 'local' },
        { id: 't3', title: 'Pixel Dreams', artist: '8bit Guy', duration: 96, genre: 'steam' },
        { id: 't4', title: 'Lost in Space', artist: 'EFHT', duration: 215, genre: 'mafe' },
        { id: 't5', title: 'QWERTY Song', artist: 'Web Radio', duration: 173, genre: 'web' }
      ],
      current: 0, playing: false, repeat: false, position: 0
    },
    browser: {
      home: 'https://mafehelper1.github.io',
      history: [],
      quick: [
        { label: 'MaFe Online', url: 'apps/mafe-online.html' },
        { label: 'Поиск', url: 'https://www.google.com' },
        { label: 'YouTube', url: 'https://www.youtube.com' },
        { label: 'GitHub', url: 'https://github.com' }
      ]
    }
  };

  var state = {
    settings: Object.assign({}, defaultSettings, storage.get('settings', {})),
    data: Object.assign({}, defaultData, storage.get('data', {})),
    setupDone: storage.get('setupDone', false),
    currentApp: 'main',
    currentSub: null,
    params: {},
    stack: [],
    touchCount: 0,
    gamepadName: null,
    booted: false
  };

  /* ── Шина событий ────────────────────────────────────────── */
  function on(event, fn) {
    (listeners[event] || (listeners[event] = [])).push(fn);
  }
  function emit(event, payload) {
    (listeners[event] || []).forEach(function (fn) {
      try { fn(payload); } catch (e) { console.error('[MaFeOS] listener', event, e); }
    });
  }

  /* ── Уведомления ─────────────────────────────────────────── */
  function toast(message, type) {
    var box = document.getElementById('toasts');
    if (!box) return;
    var el = document.createElement('div');
    el.className = 'toast' + (type === 'err' ? ' err' : '');
    el.textContent = message;
    box.appendChild(el);
    setTimeout(function () {
      el.style.opacity = '0';
      el.style.transition = 'opacity .3s';
      setTimeout(function () { el.remove(); }, 320);
    }, 2800);
  }

  /* ── Приложения ──────────────────────────────────────────── */
  function registerApp(app) {
    if (!app || !app.id) throw new Error('App requires id');
    apps[app.id] = app;
  }

  function render() {
    if (!state.booted) return;
    var app = apps[state.currentApp];
    if (!app) return;
    var side = document.getElementById('side-panel');
    var content = document.getElementById('content-panel');
    side.innerHTML = app.side ? app.side(state) : '';
    content.innerHTML = app.content ? app.content(state) : '';
    side.scrollTop = 0;
    content.scrollTop = 0;
    document.getElementById('sb-app-title').textContent = app.title || app.id;
    renderDock();
    if (app.mount) app.mount(content, side);
    emit('render', { app: app.id, sub: state.currentSub });
  }

  function navigate(id, params) {
    if (!apps[id]) { toast('Приложение «' + id + '» не найдено', 'err'); return; }
    var prev = apps[state.currentApp];
    if (prev && state.currentApp !== id && prev.onLeave) prev.onLeave();
    if (state.currentApp !== id) {
      state.stack.push({ id: state.currentApp, sub: state.currentSub, params: state.params });
    }
    state.currentApp = id;
    state.currentSub = (params && params.sub) || null;
    state.params = params || {};
    render();
    var app = apps[id];
    if (app.onEnter) app.onEnter(state.params);
    emit('navigate', { id: id, params: state.params });
  }

  function back() {
    closeOverlays();
    if (document.getElementById('keyboard').classList.contains('hidden') === false) {
      OS.keyboard.close();
      return;
    }
    var app = apps[state.currentApp];
    if (app && state.currentSub && app.onBackFromSub) {
      var prevSub = state.currentSub;
      state.currentSub = null;
      render();
      if (app.onBackFromSub) app.onBackFromSub(prevSub);
      return;
    }
    if (state.stack.length) {
      var p = state.stack.pop();
      state.currentApp = p.id;
      state.currentSub = p.sub;
      state.params = p.params;
      render();
    } else if (state.currentApp !== 'main') {
      navigate('main');
    }
  }

  function refresh() { render(); }
  function saveData() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { storage.set('data', state.data); }, 120);
  }

  function setSetting(key, value) {
    state.settings[key] = value;
    storage.set('settings', state.settings);
    applyVisuals();
    emit('settings', state.settings);
  }

  function applyVisuals() {
    var body = document.body;
    body.dataset.theme = state.settings.theme || 'standart';
    body.dataset.wallpaper = state.settings.wallpaper || 'standart';
    document.documentElement.style.setProperty('--ui-scale', state.settings.scale || 1);
    document.getElementById('touch-layer').style.display = state.settings.showTouches ? '' : 'none';
  }

  /* ── Dock ────────────────────────────────────────────────── */
  var dockApps = [
    { id: 'main', icon: '🏠', label: 'Main' },
    { id: 'library', icon: '📚', label: 'Library' },
    { id: 'friends', icon: '👥', label: 'Friends' },
    { id: 'music', icon: '🎵', label: 'Music' },
    { id: 'online', icon: '🌐', label: 'Online' },
    { id: 'browser', icon: '🧭', label: 'Web' },
    { id: 'settings', icon: '⚙', label: 'Settings' }
  ];
  function renderDock() {
    var dock = document.getElementById('dock');
    dock.innerHTML = dockApps.map(function (a) {
      return '<button class="dock-item' + (a.id === state.currentApp ? ' active' : '') +
        '" data-action="nav" data-app="' + a.id + '"><span class="di-icon">' + a.icon + '</span>' + a.label + '</button>';
    }).join('');
  }

  /* ── Системные оверлеи ───────────────────────────────────── */
  function closeOverlays() {
    document.getElementById('micro-menu').classList.add('hidden');
    document.getElementById('vhome').classList.add('hidden');
    document.getElementById('modal').classList.add('hidden');
  }

  function showMicroMenu(actions) {
    var box = document.getElementById('micro-actions');
    box.innerHTML = '';
    actions.forEach(function (a) {
      var b = document.createElement('button');
      b.textContent = (a.icon ? a.icon + '  ' : '') + a.label;
      b.setAttribute('data-micro', a.id);
      b.addEventListener('click', function () {
        closeOverlays();
        if (a.fn) a.fn();
      });
      box.appendChild(b);
    });
    document.getElementById('micro-menu').classList.remove('hidden');
  }

  function openMicroMenu() {
    var app = apps[state.currentApp];
    var actions = [{ id: 'back', icon: '↩', label: 'Назад', fn: back },
      { id: 'home', icon: '☰', label: 'B.Home меню', fn: toggleVHome },
      { id: 'main', icon: '🏠', label: 'Главное меню', fn: function () { navigate('main'); } }];
    if (app && app.microActions) actions = app.microActions().concat(actions);
    showMicroMenu(actions);
  }

  var vhomeItems = [
    { id: 'main', icon: '🏠', label: 'Main' },
    { id: 'library', icon: '📚', label: 'Library' },
    { id: 'friends', icon: '👥', label: 'Friends' },
    { id: 'music', icon: '🎵', label: 'Music' },
    { id: 'account', icon: '👤', label: 'Account' },
    { id: 'settings', icon: '⚙', label: 'Settings' },
    { id: '__power', icon: '⏻', label: 'Turn off' }
  ];
  function renderVHome() {
    document.getElementById('vhome-grid').innerHTML = vhomeItems.map(function (a) {
      return '<button class="vhome-item" data-action="vhome-nav" data-app="' + a.id + '"><span>' + a.icon + '</span>' + a.label + '</button>';
    }).join('');
    var wallpapers = [
      { id: 'standart', label: 'Standart' }, { id: 'draw1', label: 'Draw 1' },
      { id: 'draw2', label: 'Draw 2' }, { id: 'minimal', label: 'Minimal' },
      { id: 'lost_in_space', label: 'Lost in Space' }, { id: 'efht', label: 'EFHT' }
    ];
    document.getElementById('vhome-wallpaper-grid').innerHTML = wallpapers.map(function (w) {
      return '<button class="wp-item wp-' + w.id + (state.settings.wallpaper === w.id ? ' active' : '') +
        '" data-action="wallpaper" data-wp="' + w.id + '">' + w.label + '</button>';
    }).join('');
  }
  function toggleVHome() {
    var el = document.getElementById('vhome');
    if (el.classList.contains('hidden')) { renderVHome(); el.classList.remove('hidden'); }
    else el.classList.add('hidden');
  }

  function showModal(title, bodyHtml, actions) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    var box = document.getElementById('modal-actions');
    box.innerHTML = '';
    (actions || []).forEach(function (a) {
      var b = document.createElement('button');
      b.className = 'btn ' + (a.cls || 'btn-secondary');
      b.textContent = a.label;
      b.addEventListener('click', function () { if (a.fn) a.fn(); });
      box.appendChild(b);
    });
    document.getElementById('modal').classList.remove('hidden');
  }

  /* ── Виртуальная клавиатура ──────────────────────────────── */
  var keyboardTarget = null;
  var kbRows = [
    'йцукенгшщзхъ'.split(''),
    'фывапролджэё'.split(''),
    ['Caps', 'ясчмитсяь', 'Enter'],
    ['Shift', 'zxcvbnm', '123', 'Space']
  ];
  function renderKeyboard() {
    document.getElementById('kb-rows').innerHTML = kbRows.map(function (row) {
      return '<div class="kb-row">' + row.map(function (k) {
        if (k === 'ясчмитсяь' || k === 'zxcvbnm') {
          return '<button class="kb-btn" data-key="' + k.split('').join(' ') + '">' + k.toUpperCase() + '</button>';
        }
        var wide = (k === 'Caps' || k === 'Enter' || k === 'Shift' || k === 'Space' || k === '123');
        var label = ({ Space: 'Пробел', Caps: 'Caps', Shift: 'Shift', Enter: '↵' })[k] || k;
        return '<button class="kb-btn' + (wide ? ' wide' : '') + '" data-key="' + k + '">' + label + '</button>';
      }).join('') + '</div>';
    }).join('');
  }
  var keyboard = {
    open: function (input, label) {
      keyboardTarget = input || null;
      document.getElementById('kb-target-label').textContent = label || 'Ввод';
      renderKeyboard();
      document.getElementById('keyboard').classList.remove('hidden');
      emit('keyboard', { open: true });
    },
    close: function () {
      document.getElementById('keyboard').classList.add('hidden');
      keyboardTarget = null;
      emit('keyboard', { open: false });
    },
    isOpen: function () { return !document.getElementById('keyboard').classList.contains('hidden'); },
    type: function (key) {
      if (!keyboardTarget) {
        var active = document.activeElement;
        if (active && /INPUT|TEXTAREA/.test(active.tagName)) keyboardTarget = active;
      }
      if (!keyboardTarget) return;
      if (key === 'Backspace') {
        keyboardTarget.value = keyboardTarget.value.slice(0, -1);
      } else if (key === 'Enter') {
        keyboardTarget.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      } else if (key === 'Space') {
        keyboardTarget.value += ' ';
      } else if (key.length > 1 && key.indexOf(' ') !== -1 && key !== 'Backspace') {
        key.split(' ').forEach(function (ch) { keyboardTarget.value += ch; });
      } else if (/^[a-zA-Z0-9]$/.test(key)) {
        keyboardTarget.value += key;
      }
      keyboardTarget.dispatchEvent(new Event('input', { bubbles: true }));
      keyboardTarget.focus();
    },
    getTarget: function () { return keyboardTarget; }
  };

  /* ── Строка состояния ────────────────────────────────────── */
  function updateStatus() {
    var now = new Date();
    var clock = document.getElementById('sb-clock');
    var date = document.getElementById('sb-date');
    if (clock) clock.textContent = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    if (date) date.textContent = now.toLocaleDateString(state.settings.language === 'en' ? 'en-US' : 'ru-RU',
      { day: 'numeric', month: 'short' });

    var wifi = document.getElementById('sb-wifi');
    if (wifi) {
      var online = navigator.onLine;
      wifi.classList.toggle('off', !online);
      wifi.querySelector('b').textContent = online ? 'Wi-Fi' : 'нет';
    }
    var pad = document.getElementById('sb-pad');
    if (pad) {
      pad.classList.toggle('off', !state.gamepadName);
      pad.querySelector('b').textContent = state.gamepadName || '—';
    }
    var touch = document.getElementById('sb-touch');
    if (touch) touch.querySelector('b').textContent = state.touchCount;
  }
  setInterval(updateStatus, 1000);

  /* ── Глобальная делегация кликов ─────────────────────────── */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-action]');
    if (!el) return;
    var a = el.dataset.action;
    if (a === 'nav') { closeOverlays(); navigate(el.dataset.app, { sub: el.dataset.sub }); return; }
    if (a === 'back') { back(); return; }
    if (a === 'home') { toggleVHome(); return; }
    if (a === 'vhome-nav') {
      closeOverlays();
      if (el.dataset.app === '__power') {
        showModal('Turn off', '<p>Перезагрузка или выключение Raspberry Pi выполняется системой.</p>' +
          '<p class="setup-note">Команда для терминала: <b>sudo poweroff</b> или <b>sudo reboot</b>. ' +
          'Если включен автозапуск в kiosk-режиме, просто закройте это окно.</p>',
          [{ label: 'Закрыть', cls: 'btn-ghost', fn: closeOverlays }]);
      } else navigate(el.dataset.app);
      return;
    }
    if (a === 'wallpaper') { setSetting('wallpaper', el.dataset.wp); renderVHome(); return; }
    if (a === 'close-overlays') { closeOverlays(); return; }
    if (a === 'kb-close') { keyboard.close(); return; }
    var app = apps[state.currentApp];
    if (app && app.onAction) app.onAction(a, el, e);
  });

  /* ── Публичный API ───────────────────────────────────────── */
  OS.storage = storage;
  OS.state = state;
  OS.apps = apps;
  OS.on = on;
  OS.emit = emit;
  OS.toast = toast;
  OS.registerApp = registerApp;
  OS.navigate = navigate;
  OS.back = back;
  OS.refresh = refresh;
  OS.saveData = saveData;
  OS.setSetting = setSetting;
  OS.applyVisuals = applyVisuals;
  OS.render = render;
  OS.updateStatus = updateStatus;
  OS.closeOverlays = closeOverlays;
  OS.openMicroMenu = openMicroMenu;
  OS.toggleVHome = toggleVHome;
  OS.showModal = showModal;
  OS.keyboard = keyboard;
  OS.dockApps = dockApps;

  applyVisuals();
})(window.MaFeOS);
