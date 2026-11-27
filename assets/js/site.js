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

  const world = document.getElementById("gta-world");
  const main = document.getElementById("main-content");
  const welcome = document.getElementById("gta-welcome");
  const signal = window.__gtaHomeController?.signal;
  if (!world || !welcome || window.__gtaGreeted) return;

  // Keep a visitor's original number. Local previews never increment the tally.
  const local = ["localhost", "127.0.0.1"].includes(location.hostname) || location.protocol === "file:";
  const numberKey = "gta-viewer-number";
  let saved = 0;
  let seen = false;
  try {
    saved = Number(localStorage.getItem(numberKey));
    seen = localStorage.getItem("gta-viewer-count-seen") === "1";
  } catch (_) {}
  const validCount = value => Number.isSafeInteger(value) && value > 0;
  if (!window.__gtaViewerCount) {
    window.__gtaViewerCount = validCount(saved) ? Promise.resolve(saved) :
      fetch("https://abacus.jasoncameron.dev/" + (local || seen ? "get" : "hit") + "/janimaharsh.com/home", { signal: AbortSignal.timeout(2500) })
        .then(response => response.ok ? response.json() : null)
        .then(data => {
          const count = data?.value;
          if (!validCount(count)) return 0;
          if (!local) {
            try {
              localStorage.setItem(numberKey, String(count));
              localStorage.setItem("gta-viewer-count-seen", "1");
            } catch (_) {}
          }
          return count;
        })
        .catch(() => 0);
  }

  let countReady = false;
  let viewer = 0;
  let dismissTimer;
  let animation;
  const observer = new MutationObserver(announce);
  observer.observe(main, { attributes: true, attributeFilter: ["data-mode", "aria-busy"] });
  observer.observe(world, { attributes: true, attributeFilter: ["class"] });
  function announce() {
    if (!countReady || signal?.aborted || window.__gtaGreeted ||
        main.dataset.mode !== "world" || main.getAttribute("aria-busy") !== "false") return;
    if (matchMedia("(max-width:820px) and (max-height:740px)").matches &&
        !world.classList.contains("is-exploring")) return;
    window.__gtaGreeted = true;
    observer.disconnect();
    welcome.querySelector("[data-viewer-message]").textContent = validCount(viewer)
      ? "You're the " + ordinal(viewer) + " viewer."
      : "Grove Street. Home.";
    welcome.hidden = false;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    animation = welcome.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduced ? 0 : 450, fill: "both" });
    dismissTimer = setTimeout(async () => {
      animation = welcome.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduced ? 0 : 450, fill: "both" });
      try { await animation.finished; } catch (_) { return; }
      welcome.hidden = true;
    }, 7000);
  }
  window.__gtaViewerCount.then(count => {
    viewer = count;
    countReady = true;
    announce();
  });
  signal?.addEventListener("abort", () => {
    observer.disconnect();
    clearTimeout(dismissTimer);
    animation?.cancel();
  }, { once: true });
})();
