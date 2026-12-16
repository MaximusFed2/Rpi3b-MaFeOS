/* ============================================================
   MaFe OS — первоначальная настройка
   Запускается при первом включении (и из Settings → повторить).
   ============================================================ */
(function (OS) {
  'use strict';

  var index = 0;
  var wizard = null;
  var calibration = [false, false, false, false, false];
  var padDetected = false;
  var padWatch = null;

  var steps = [
    {
      title: 'Добро пожаловать',
      render: function () {
        return '<h1>Привет! Это MaFe OS</h1>' +
          '<p class="lead">Оболочка для Raspberry Pi 3B+ с 7-дюймовым сенсорным экраном. ' +
          'Поддерживаются 5 одновременных касаний и геймпад. Сейчас проведём первичную настройку — ' +
          'она займёт меньше минуты.</p>' +
          '<div class="grid-2">' +
          '<div class="card"><div class="card-big">👆</div><h3>Сенсорный экран</h3><p>До 5 пальцев одновременно</p></div>' +
          '<div class="card"><div class="card-big">🎮</div><h3>Геймпад</h3><p>Дублирует все действия меню</p></div>' +
          '</div>';
      }
    },
    {
      title: 'Язык',
      render: function () {
        return '<h1>Выберите язык</h1><p class="lead">Язык интерфейса и строк состояния.</p>' +
          '<div class="setup-choice">' +
          '<button class="choice-btn' + (OS.state.settings.language === 'ru' ? ' active' : '') + '" data-setup-lang="ru">' +
          '<span class="ci">🇷🇺</span><span>Русский<small>Основной язык разработки</small></span></button>' +
          '<button class="choice-btn' + (OS.state.settings.language === 'en' ? ' active' : '') + '" data-setup-lang="en">' +
          '<span class="ci">🇬🇧</span><span>English<small>English interface</small></span></button>' +
          '</div>';
      }
    },
    {
      title: 'Сеть',
      render: function () {
        var online = navigator.onLine;
        return '<h1>Подключение к сети</h1>' +
          '<p class="lead">MaFe Online и веб-браузер требуют интернет. Проверьте подключение ' +
          'через Wi-Fi или кабель.</p>' +
          '<div class="card"><h3>' + (online ? '📶 Wi-Fi подключён' : '⚠ Нет подключения') + '</h3>' +
          '<p>' + (online ? 'Сеть доступна — можно продолжать. Настройте подключение в системе Raspberry Pi OS, ' +
            'если нужно выбрать другую точку доступа.' : 'Подключитесь к сети в настройках Raspberry Pi OS. ' +
            'ОС работает и без интернета — онлайн-разделы будут недоступны.') + '</p></div>' +
          '<button class="btn btn-secondary" data-setup-check="1" style="margin-top:16px">⟳ Проверить снова</button>' +
          '<p class="setup-note">Статус сети всегда виден в строке состояния сверху.</p>';
      }
    },
    {
      title: 'Экран',
      render: function () {
        return '<h1>Настройка экрана</h1>' +
          '<p class="lead">Выберите разрешение вашего 7-дюймового экрана — подстроим размеры элементов.</p>' +
          '<div class="setup-choice">' +
          '<button class="choice-btn' + (OS.state.settings.scale === 0.9 ? ' active' : '') + '" data-setup-scale="0.9">' +
          '<span class="ci">📱</span><span>800 × 480<small>Компактный масштаб</small></span></button>' +
          '<button class="choice-btn' + (OS.state.settings.scale === 1 ? ' active' : '') + '" data-setup-scale="1">' +
          '<span class="ci">🖥</span><span>1024 × 600<small>Стандартный масштаб</small></span></button>' +
          '<button class="choice-btn' + (OS.state.settings.scale === 1.1 ? ' active' : '') + '" data-setup-scale="1.1">' +
          '<span class="ci">🔍</span><span>Крупные элементы<small>Удобно для пальцев</small></span></button>' +
          '</div>';
      }
    },
    {
      title: 'Оформление',
      render: function () {
        var themes = [
          { id: 'standart', label: 'Standart' }, { id: 'light', label: 'Light' },
          { id: 'draw1', label: 'Draw 1' }, { id: 'draw2', label: 'Draw 2' }, { id: 'minimal', label: 'Minimal' }
        ];
        var wps = [
          { id: 'standart', label: 'Standart' }, { id: 'draw1', label: 'Draw 1' },
          { id: 'draw2', label: 'Draw 2' }, { id: 'minimal', label: 'Minimal' },
          { id: 'lost_in_space', label: 'Lost in Space' }, { id: 'efht', label: 'EFHT' }
        ];
        return '<h1>Тема и заставка</h1><p class="lead">Все варианты взяты из набросков MaFe OS.</p>' +
          '<label class="field-label">Тема</label><div class="tabs">' + themes.map(function (t) {
            return '<button class="tab' + (OS.state.settings.theme === t.id ? ' active' : '') +
              '" data-setup-theme="' + t.id + '">' + t.label + '</button>';
          }).join('') + '</div>' +
          '<label class="field-label">Заставка</label><div class="wallpaper-grid">' + wps.map(function (w) {
            return '<button class="wp-item wp-' + w.id + (OS.state.settings.wallpaper === w.id ? ' active' : '') +
              '" data-setup-wp="' + w.id + '">' + w.label + '</button>';
          }).join('') + '</div>';
      }
    },
    {
      title: 'Калибровка касаний',
      render: function () {
        return '<h1>Проверка экрана</h1>' +
          '<p class="lead">Нажмите на все 5 точек. Можно делать это одновременно — ' +
          'экран поддерживает 5 касаний. Данные используются для проверки мультитача.</p>' +
          '<div class="calib-grid">' + calibration.map(function (done, i) {
            return '<div class="calib-target' + (done ? ' touched' : '') + '" data-calib="' + i + '">' +
              (done ? '✓' : (i + 1)) + '</div>';
          }).join('') + '</div>' +
          '<p class="setup-note" id="calib-status">Отмечено: ' + calibration.filter(Boolean).length + ' / 5</p>';
      }
    },
    {
      title: 'Геймпад',
      render: function () {
        return '<h1>Геймпад</h1>' +
          '<p class="lead">Нажмите кнопку <b>A</b> на геймпаде, чтобы проверить подключение. ' +
          'Управление: L-стик — перемещение, A — подтвердить, B — назад, Y — микро-меню, Home — B.Home.</p>' +
          '<div class="card"><div class="card-big">' + (padDetected ? '✅' : '🎮') + '</div>' +
          '<h3 id="pad-status">' + (padDetected ? 'Геймпад обнаружен' : 'Ожидание нажатия A…') + '</h3>' +
          '<p>' + (OS.state.gamepadName ? escPad(OS.state.gamepadName) : 'Подключите геймпад через USB или Bluetooth') + '</p></div>' +
          '<p class="setup-note">Если геймпада нет — пропустите шаг. Все действия доступны касаниями.</p>';
      }
    },
    {
      title: 'Готово',
      render: function () {
        return '<h1>Настройка завершена</h1>' +
          '<p class="lead">MaFe OS готова к работе. Помните жесты:</p>' +
          '<div class="list">' +
          '<div class="list-row"><div class="lr-avatar">2</div><div class="lr-main"><div class="lr-title">Два пальца — назад</div></div></div>' +
          '<div class="list-row"><div class="lr-avatar">3</div><div class="lr-main"><div class="lr-title">Три пальца — B.Home меню</div></div></div>' +
          '<div class="list-row"><div class="lr-avatar">4</div><div class="lr-main"><div class="lr-title">Четыре — микро-меню</div></div></div>' +
          '<div class="list-row"><div class="lr-avatar">5</div><div class="lr-main"><div class="lr-title">Пять — главное меню</div></div></div>' +
          '</div>';
      }
    }
  ];

  function escPad(s) { return String(s).replace(/[&<>]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]; }); }

  function renderSteps() {
    document.getElementById('setup-steps').innerHTML = steps.map(function (s, i) {
      var cls = i === index ? ' current' : (i < index ? ' done' : '');
      return '<div class="setup-step' + cls + '"><span class="sn">' + (i < index ? '✓' : i + 1) + '</span>' + s.title + '</div>';
    }).join('');
  }

  function render() {
    var step = steps[index];
    document.getElementById('setup-body').innerHTML = step.render();
    document.getElementById('setup-progress-bar').style.width = Math.round(index / (steps.length - 1) * 100) + '%';
    document.getElementById('setup-back').style.visibility = index === 0 ? 'hidden' : 'visible';
    var next = document.getElementById('setup-next');
    next.textContent = index === steps.length - 1 ? 'Готово →' : 'Далее →';
    renderSteps();
    bindStep();
  }

  function bindStep() {
    var body = document.getElementById('setup-body');
    body.querySelectorAll('[data-setup-lang]').forEach(function (b) {
      b.addEventListener('click', function () { OS.setSetting('language', b.dataset.setupLang); render(); });
    });
    body.querySelectorAll('[data-setup-scale]').forEach(function (b) {
      b.addEventListener('click', function () { OS.setSetting('scale', +b.dataset.setupScale); render(); });
    });
    body.querySelectorAll('[data-setup-theme]').forEach(function (b) {
      b.addEventListener('click', function () { OS.setSetting('theme', b.dataset.setupTheme); render(); });
    });
    body.querySelectorAll('[data-setup-wp]').forEach(function (b) {
      b.addEventListener('click', function () { OS.setSetting('wallpaper', b.dataset.setupWp); render(); });
    });
    body.querySelector('[data-setup-check]') && body.querySelector('[data-setup-check]').addEventListener('click', function () {
      OS.toast(navigator.onLine ? 'Сеть доступна' : 'Нет подключения');
      render();
    });
    body.querySelectorAll('[data-calib]').forEach(function (t) {
      t.addEventListener('pointerdown', function (e) {
        var i = +t.dataset.calib;
        if (!calibration[i]) {
          calibration[i] = true;
          t.classList.add('touched');
          t.textContent = '✓';
          var status = document.getElementById('calib-status');
          if (status) status.textContent = 'Отмечено: ' + calibration.filter(Boolean).length + ' / 5';
          OS.toast('Касание ' + (i + 1) + ' зарегистрировано');
        }
        e.stopPropagation();
      });
    });
  }

  function startPadWatch() {
    if (padWatch) clearInterval(padWatch);
    padWatch = setInterval(function () {
      if (padDetected || index !== 6) return;
      var pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (var i = 0; i < pads.length; i++) {
        if (pads[i] && pads[i].buttons[0] && pads[i].buttons[0].pressed) {
          padDetected = true;
          var st = document.getElementById('pad-status');
          if (st) st.textContent = 'Геймпад обнаружен';
          OS.toast('Геймпад подключён');
          break;
        }
      }
    }, 100);
  }

  function finish() {
    if (padWatch) clearInterval(padWatch);
    OS.storage.set('setupDone', true);
    OS.state.setupDone = true;
    wizard.classList.add('hidden');
    if (OS.boot && OS.boot.startShell) OS.boot.startShell();
  }

  OS.setup = {
    start: function () {
      wizard = document.getElementById('setup');
      index = 0;
      calibration = [false, false, false, false, false];
      padDetected = false;
      wizard.classList.remove('hidden');
      document.getElementById('setup-back').addEventListener('click', function () {
        if (index > 0) { index--; render(); }
      });
      document.getElementById('setup-next').addEventListener('click', function () {
        if (index === steps.length - 1) { finish(); return; }
        index++;
        render();
      });
      startPadWatch();
      render();
    },
    finish: finish
  };
})(window.MaFeOS);
