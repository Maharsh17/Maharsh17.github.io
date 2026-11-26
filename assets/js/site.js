/* Shared layer for the combined GTA site.
 *
 * Each page tags itself with <body data-section="..."> and loads the
 * notification library from gtasa-notification.js. That library appends its own
 * fixed-position containers to <body> and its CSS is fully namespaced under
 * .gtasa-notification*, which is why it can run on top of any page here without
 * disturbing that page's own styles.
 *
 * Sections in use:
 *   main, brief, missions, loadgame, options, map, quitgame, wasted
 *
 * GTASA.notification(messageOrOptions, position, time)
 *   message   string, "~n~" becomes a line break
 *   position  "top left" | "top right" | "bottom left" | "bottom right"
 *   time      milliseconds on screen (last 20% is the fade)
 *   options form also takes { enableSound: bool, soundUrl: string }
 */

// Loading and the world share one controller. Portfolio panels keep it alive.
(function () {
  if (window.__gtaHomeController) window.__gtaHomeController.abort();
  const world = document.getElementById("gta-world");
  if (!world) return;
  const controller = new AbortController();
  window.__gtaHomeController = controller;
  const signal = controller.signal;
  const loading = document.getElementById("gta-loading");
  const brief = document.getElementById("gta-brief");
  const enter = brief.querySelector("[data-enter-world]");
  const progress = document.getElementById("gta-loading-progress");
  const loadingStatus = document.getElementById("gta-loading-status");
  const missions = [...world.querySelectorAll(".gta-mission")];
  const arrival = document.getElementById("gta-arrival");
  function dismissArrival() {
    if (world.classList.contains("is-exploring")) return;
    window.__gtaExploring = true;
    arrival.inert = true;
    world.classList.add("is-exploring");
  }
  if (window.__gtaExploring) dismissArrival();
  listen(world, "gta:exploring", dismissArrival);
  let mode = "loading";
  let ready = false;
  function listen(node, event, fn) {
    node.addEventListener(event, fn, { signal });
  }
  const main = document.getElementById("main-content");
  const curtain = main.querySelector(".gta-scene-curtain");
  const panels = { loading, brief, world };
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const resumeWorld = Boolean(window.__gtaEnteredWorld);
  const returning = resumeWorld || Boolean(window.__gtaOverviewSeen);
  let destination = null;
  let transitionVersion = 0;
  let curtainAnimation;
  let openingTimer;
  let artworkShownAt = performance.now();
  const artwork = loading.querySelector("img");
  const artworkReady = artwork
    .decode()
    .then(() => {
      artworkShownAt = performance.now();
    })
    .catch(() => {
      artworkShownAt = performance.now() - 1800;
    });
  if (returning) loading.dataset.returning = "true";

  function showMode(next) {
    const changed = mode !== next;
    mode = next;
    if (next === "brief") {
      window.__gtaOverviewSeen = true;
      if (changed) brief.scrollTop = 0;
    }
    if (next === "world") window.__gtaEnteredWorld = true;
    main.dataset.mode = next;
    for (const [name, panel] of Object.entries(panels))
      panel.hidden = name !== next;
    document.body.classList.toggle("gta-menu-open", next !== "world");
    world.dispatchEvent(
      new CustomEvent("gta:mode", { detail: { mode: document.querySelector("#grove-panel[open]") ? "content" : next } }),
    );
  }
  function focusMode() {
    if (document.querySelector("#grove-panel[open]")) return;
    const target = mode === "brief"
      ? document.getElementById("gta-brief-name")
      : main;
    target.focus({ preventScroll: true });
  }
  async function fadeCurtain(opacity, duration) {
    const from = getComputedStyle(curtain).opacity;
    curtainAnimation?.cancel();
    curtainAnimation = curtain.animate([{ opacity: from }, { opacity }], {
      duration,
      easing: opacity ? "ease-in" : "cubic-bezier(.4,0,.2,1)",
      fill: "forwards",
    });
    await curtainAnimation.finished;
    curtain.style.opacity = String(opacity);
  }
  async function setMode(next, { instant = false, quick = false } = {}) {
    if (signal.aborted || destination === next) return;
    destination = next;
    const version = ++transitionVersion;
    clearTimeout(openingTimer);
    const opacity = getComputedStyle(curtain).opacity;
    curtainAnimation?.cancel();
    curtain.style.opacity = opacity;
    for (const panel of Object.values(panels)) panel.inert = true;
    world.dispatchEvent(new Event("gta:transition"));
    main.setAttribute("aria-busy", "true");
    curtain.hidden = false;
    const opening = mode === "loading" && !returning;
    const entering = mode === "brief" && next === "world";
    const exitMs = reducedMotion.matches
      ? 80
      : quick
        ? 120
        : entering
          ? 280
          : opening
            ? 240
            : 110;
    const revealMs = reducedMotion.matches
      ? 80
      : quick
        ? 260
        : entering
          ? 600
          : opening
            ? 500
            : 180;
    try {
      if (mode !== next && !instant) await fadeCurtain(1, exitMs);
      if (version !== transitionVersion || signal.aborted) return;
      showMode(next);
      if (!instant) {
        // Render the destination, including CJ's first frame, while fully covered.
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
        if (version !== transitionVersion || signal.aborted) return;
        await fadeCurtain(0, revealMs);
      }
      if (version !== transitionVersion || signal.aborted) return;
      curtainAnimation?.cancel();
      curtain.style.opacity = "0";
      curtain.hidden = true;
      for (const panel of Object.values(panels)) panel.inert = false;
      if (document.querySelector("#grove-panel[open]")) world.inert = true;
      main.setAttribute("aria-busy", "false");
      focusMode();
    } catch (error) {
      // Superseded handoffs and navigation cancel their Web Animations promises.
      if (error.name !== "AbortError") throw error;
    }
  }
  async function finishOpening() {
    await artworkReady;
    if (signal.aborted || destination !== "loading") return;
    const remaining = returning
      ? 0
      : Math.max(0, 1800 - (performance.now() - artworkShownAt));
    openingTimer = setTimeout(() => {
      if (!signal.aborted && destination === "loading")
        setMode(world.classList.contains("is-3d") ? "world" : "brief");
    }, remaining);
  }
  signal.addEventListener(
    "abort",
    () => {
      ++transitionVersion;
      clearTimeout(openingTimer);
      curtainAnimation?.cancel();
    },
    { once: true },
  );
  enter.hidden = false;
  enter.disabled = true;
  enter.textContent = "Loading Grove Street...";
  listen(world, "gta:loading", function (e) {
    const value = Math.min(99, Math.round(e.detail.progress * 100));
    progress.value = Math.max(progress.value, value);
    progress.textContent = progress.value + "%";
    if (loadingStatus.textContent !== e.detail.label)
      loadingStatus.textContent = e.detail.label;
  });
  listen(world, "gta:ready", function (e) {
    ready = true;
    progress.value = 100;
    progress.textContent = "100%";
    enter.disabled = false;
    enter.textContent = e.detail.available
      ? "Enter Grove Street"
      : "Explore the portfolio";
    document.getElementById("gta-brief-note").textContent = e.detail.available
      ? "Explore my portfolio as CJ."
      : "The 3D scene could not load. All portfolio links are still available.";
    if (destination === "loading") {
      loadingStatus.textContent = e.detail.available
        ? returning
          ? "Returning to Grove Street"
          : "Welcome to Grove Street"
        : "Overview ready";
      finishOpening();
    }
  });
  listen(loading.querySelector("[data-skip-loading]"), "click", () =>
    setMode("brief", { quick: true }),
  );
  listen(enter, "click", function () {
    if (!ready) return;
    window.__gtaEnteredWorld = true;
    setMode("world");
  });
  function selectMission(link) {
    missions.forEach((n) => n.classList.toggle("is-active", n === link));
  }
  listen(world, "mouseover", (e) => {
    const link = e.target.closest(".gta-mission");
    if (link) selectMission(link);
  });
  listen(world, "focusin", (e) => {
    const link = e.target.closest(".gta-mission");
    if (link) selectMission(link);
  });
  listen(document, "keydown", function (e) {
    if (e.key === "Escape" && !e.repeat && !e.defaultPrevented &&
        !document.querySelector("dialog[open]") && mode === "brief" && ready) {
      e.preventDefault();
      setMode("world");
    }
  });
  setMode(returning && !resumeWorld ? "brief" : "loading", { instant: true });
})();

(function () {
  // Only the main menu speaks on entry. Firing on every section turns a nice
  // moment into background noise, so the rest never run this at all.
  if (document.body.dataset.section !== "main" || typeof GTASA === "undefined")
    return;

  // 11th, 12th and 13th are the exceptions every naive version of this gets
  // wrong, so they are checked before the last digit is looked at.
  function ordinal(n) {
    var label = n.toLocaleString();
    var tens = n % 100;
    if (tens >= 11 && tens <= 13) return label + "th";
    switch (n % 10) {
      case 1:
        return label + "st";
      case 2:
        return label + "nd";
      case 3:
        return label + "rd";
      default:
        return label + "th";
    }
  }

  // A static site cannot count its own visitors, so the tally lives on a free
  // keyless counter. /hit/ increments and returns the new value; /get/ only
  // reads, which is what local development uses so that reloading this page
  // fifty times while working on it does not inflate the real number.
  var COUNTER = "https://abacus.jasoncameron.dev/";
  var LOCAL =
    location.hostname === "localhost" ||
    location.hostname === "127.0.0.1" ||
    location.protocol === "file:";

  // ponytail: sound is off on purpose. Browsers block audio until the user
  // has clicked something, so an entry notification is silent no matter what
  // we pass.

  // This file re-runs on every client-side swap, so returning to the main
  // menu would otherwise greet and re-count the visitor each time. The flag
  // lives on window because the swap re-executes this whole closure.
  if (window.__gtaGreeted) return;
  window.__gtaGreeted = true;

  // Only a first visit increments the counter; every later visit reads it.
  // That keeps the number a count of people rather than of page loads while
  // still showing the tally every time. localStorage can throw when storage
  // is blocked, in which case every visit reads as the first one.
  var SEEN = "gta-viewer-count-seen";
  var seen = false;
  try {
    seen = localStorage.getItem(SEEN) === "1";
  } catch (e) {}

  var announced = false;

  function announce(count) {
    if (announced) return;
    announced = true;
    var message = "Welcome CJ";
    // The greeting has to stand on its own. If the counter is slow, down or
    // blocked, the visitor still gets the same welcome minus one line,
    // rather than an apology or a zero presented as a real tally.
    if (count > 0) {
      message += "~n~~n~You're the " + ordinal(count) + " viewer";
      // Marked only once the tally is actually on screen, so a counter
      // outage does not silently spend the visitor's one shot at it.
      try {
        localStorage.setItem(SEEN, "1");
      } catch (e) {}
    }
    var greeting = document.querySelector(".gta-help");
    if (greeting) {
      greeting.title =
        count > 0
          ? "Welcome CJ. Viewer " + count.toLocaleString() + "."
          : "Welcome CJ.";
      return;
    }
    GTASA.notification({
      message: message,
      position: "bottom right",
      time: 6000,
      enableSound: false,
    });
  }

  setTimeout(function () {
    announce(0);
  }, 2500);

  fetch(COUNTER + (LOCAL || seen ? "get" : "hit") + "/janimaharsh.com/home")
    .then(function (r) {
      return r.ok ? r.json() : null;
    })
    .then(function (d) {
      announce(d && d.value ? d.value : 0);
    })
    .catch(function () {
      announce(0);
    });
})();
