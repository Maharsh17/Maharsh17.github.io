/* Real session cheats for the bounded Grove Street playground. */
(function () {
  if (window.GroveCheats) return;
  const state = {
    money: 0, health: 100, armor: 0, wanted: 0,
    wantedLocked: false, invulnerable: false, superJump: false,
    jetpack: false, timeScale: 1, gameMinutes: 360,
  };
  const base = document.currentScript.src;
  const tone = new Audio(new URL('../vendor/notify/sounds/notification.wav', base));
  tone.volume = 0.25;
  const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)');
  let buffer = '', lastLetter = 0, feedbackTimer, feedbackAnimation, starTimer;
  let moneyFrame = 0, displayedMoney = 0, moneyTarget = 0, lastWanted = 0;
  let moneyElement = null;
  const snapshot = () => ({ ...state });
  function describeHud(hud) {
    if (!hud) return;
    hud.setAttribute('aria-label', 'Game time ' + hud.querySelector('#gta-clock').textContent +
      '. Money $' + state.money.toLocaleString('en-US') + '. Health ' + state.health +
      ' percent. Armor ' + state.armor + ' percent. Wanted level ' + state.wanted + ' of 6.');
  }
  function paintClock() {
    const clock = document.getElementById('gta-clock');
    if (!clock) return;
    const minutes = Math.floor(state.gameMinutes);
    const text = String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
    if (clock.textContent !== text) {
      clock.textContent = text;
      describeHud(clock.closest('.gta-game-hud'));
    }
  }
  function paintMoney(element) {
    if (element !== moneyElement) {
      cancelAnimationFrame(moneyFrame);
      moneyFrame = 0;
      moneyElement = element;
      displayedMoney = moneyTarget;
    }
    if (moneyTarget === state.money) {
      element.textContent = '$' + String(Math.round(displayedMoney)).padStart(8, '0');
      return;
    }
    cancelAnimationFrame(moneyFrame);
    moneyTarget = state.money;
    const start = displayedMoney, target = moneyTarget, began = performance.now();
    function frame(now) {
      if (!element.isConnected) { displayedMoney = moneyTarget; moneyFrame = 0; return; }
      const t = reducedMotion.matches ? 1 : Math.min(1, (now - began) / 800);
      displayedMoney = Math.round(start + (target - start) * (1 - (1 - t) ** 3));
      element.textContent = '$' + String(displayedMoney).padStart(8, '0');
      moneyFrame = t < 1 ? requestAnimationFrame(frame) : 0;
    }
    frame(began);
  }

  function paint() {
    const hud = document.querySelector('.gta-game-hud');
    if (!hud) return;
    paintMoney(hud.querySelector('.gta-money'));
    paintClock();
    hud.style.setProperty('--health', state.health + '%');
    hud.style.setProperty('--armor', state.armor + '%');
    hud.querySelector('.gta-armor').hidden = state.armor === 0;
    const stars = [...hud.querySelectorAll('.gta-star')];
    stars.forEach((star, i) => {
      star.classList.toggle('is-lit', i < state.wanted);
      if (state.wanted !== lastWanted)
        star.classList.toggle('is-new', i >= lastWanted && i < state.wanted);
    });
    if (state.wanted !== lastWanted) {
      clearTimeout(starTimer);
      starTimer = setTimeout(() => stars.forEach(star => star.classList.remove('is-new')), 2400);
      lastWanted = state.wanted;
    }
    hud.dataset.wanted = state.wanted;
    hud.dataset.health = state.health;
    hud.dataset.armor = state.armor;
    hud.dataset.invulnerable = state.invulnerable;
    describeHud(hud);
  }
  function publish() {
    paint();
    window.dispatchEvent(new CustomEvent('gta:stats', { detail: snapshot() }));
  }
  function hideFeedback() {
    clearTimeout(feedbackTimer);
    feedbackAnimation?.cancel();
    const feedback = document.getElementById('gta-help-message');
    if (feedback) feedback.hidden = true;
  }
  function showHelp(message, { duration = 4000, description = '', kind = 'info' } = {}) {
    const feedback = document.getElementById('gta-help-message');
    hideFeedback();
    if (feedback) {
      feedback.textContent = message;
      feedback.setAttribute('aria-label', description ? message + ' ' + description : message);
      feedback.dataset.kind = kind;
      feedback.hidden = false;
      if (!reducedMotion.matches) feedbackAnimation = feedback.animate([
        { opacity: 0 }, { opacity: 1, offset: 0.06 },
        { opacity: 1, offset: 0.88 }, { opacity: 0 },
      ], { duration, fill: 'both' });
      feedbackTimer = setTimeout(hideFeedback, duration);
    }
  }
  window.GroveHelp = { show: showHelp, hide: hideFeedback };
  function flash(description, deactivated) {
    showHelp(deactivated ? 'Cheat deactivated' : 'Cheat activated', { description, kind: 'cheat' });
    tone.currentTime = 0;
    tone.play().catch(() => {});
  }
  const codes = {
    HESOYAM() {
      state.money = Math.min(99999999, state.money + 250000);
      state.health = state.armor = 100;
      return '$250,000, health and armor';
    },
    BAGUVIX() {
      state.invulnerable = !state.invulnerable;
      if (state.invulnerable) state.health = 100;
      return 'Invulnerability ' + (state.invulnerable ? 'on' : 'off');
    },
    AEZAKMI() {
      state.wantedLocked = !state.wantedLocked;
      if (state.wantedLocked) state.wanted = 0;
      return 'Never wanted ' + (state.wantedLocked ? 'on' : 'off');
    },
    BRINGITON() {
      state.wantedLocked = false;
      state.wanted = 6;
      return 'Six-star wanted level';
    },
    ASNAEB() {
      state.wanted = 0;
      return 'Wanted level cleared';
    },
    OSRBLHH() {
      state.wantedLocked = false;
      state.wanted = Math.min(6, state.wanted + 2);
      return 'Wanted level raised';
    },
    ROCKETMAN() {
      state.jetpack = !state.jetpack;
      return 'Jetpack ' + (state.jetpack ? 'equipped' : 'removed');
    },
    KANGAROO() {
      state.superJump = !state.superJump;
      return 'Super jump ' + (state.superJump ? 'on' : 'off');
    },
    SPEEDITUP() {
      state.timeScale = Math.min(4, state.timeScale * 2);
      return 'Game speed ' + state.timeScale + 'x';
    },
    SLOWITDOWN() {
      state.timeScale = Math.max(0.25, state.timeScale / 2);
      return 'Game speed ' + state.timeScale + 'x';
    },
  };
  function playing() {
    const world = document.getElementById('gta-world');
    return world && !world.hidden && !world.inert && world.querySelector('#gta-scene')?.dataset.ready === 'true' &&
      !document.querySelector('dialog[open]') && state.health > 0;
  }
  function activate(code) {
    const description = codes[code]();
    publish();
    window.dispatchEvent(new CustomEvent('gta:cheat', { detail: { code, state: snapshot() } }));
    document.getElementById('gta-world')?.dispatchEvent(new Event('gta:exploring'));
    const toggles = { BAGUVIX: 'invulnerable', AEZAKMI: 'wantedLocked', ROCKETMAN: 'jetpack', KANGAROO: 'superJump' };
    flash(description, Boolean(toggles[code] && !state[toggles[code]]));
  }
  window.GroveCheats = {
    get state() { return snapshot(); },
    advanceTime(seconds) {
      if (Number.isFinite(seconds) && seconds > 0) state.gameMinutes = (state.gameMinutes + seconds) % 1440;
      paintClock();
      return state.gameMinutes;
    },
    removeJetpack() {
      if (!state.jetpack) return false;
      state.jetpack = false;
      publish();
      return true;
    },
    damage(amount) {
      if (state.invulnerable || state.health === 0 || !Number.isFinite(amount) || amount <= 0) return;
      state.health = Math.max(0, state.health - Math.round(amount));
      publish();
    },
    respawn() {
      state.health = 100;
      state.armor = state.wanted = 0;
      state.jetpack = state.wantedLocked = false;
      publish();
    },
  };
  document.addEventListener('keydown', (event) => {
    if (event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey ||
      event.target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"])') || !playing()) {
      buffer = '';
      return;
    }
    if (!/^[a-z]$/i.test(event.key)) return;
    const now = performance.now();
    if (now - lastLetter > 3000) buffer = '';
    lastLetter = now;
    buffer = (buffer + event.key.toUpperCase()).slice(-16);
    const code = Object.keys(codes).find((key) => buffer.endsWith(key));
    if (code) { buffer = ''; activate(code); }
  });
  window.addEventListener('blur', () => { buffer = ''; });
  document.addEventListener('gta:mode', () => {
    buffer = '';
    hideFeedback();
    paint();
  }, true);
  document.addEventListener('gta:ready', paint, true);
  paint();
})();
