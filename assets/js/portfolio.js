/* Read real portfolio pages without replacing the Grove Street scene. */
(function () {
  const root = document.querySelector(".gta-home");
  const dialog = document.getElementById("grove-panel");
  const controller = window.__gtaHomeController;
  if (!root || !dialog || !controller) return;
  const { signal } = controller;
  const home = new URL("../../", document.currentScript.src);
  const homeTitle = document.title;
  const world = document.getElementById("gta-world");
  const title = document.getElementById("grove-panel-title");
  const content = dialog.querySelector(".grove-panel-content");
  const closeButton = dialog.querySelector(".grove-panel-close");
  const audio = document.getElementById("theme");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let version = 0, request, animation, returnFocus, depth = 0;
  let closing = false;
  let currentURL = home.href;
  const listen = (node, event, fn) => node.addEventListener(event, fn, { signal });

  function normalizeLinks(node, base) {
    node.querySelectorAll("[href], [src]").forEach((el) => {
      for (const attr of ["href", "src"])
        if (el.hasAttribute(attr))
          el.setAttribute(attr, new URL(el.getAttribute(attr), base).href);
    });
  }
  // pushState changes the document base. Pin the world's own relative assets.
  normalizeLinks(root, home);
  root.querySelectorAll("template").forEach((t) => normalizeLinks(t.content, home));

  function routeFor(value) {
    const url = new URL(value, home);
    if (url.origin !== home.origin || !url.pathname.startsWith(home.pathname)) return null;
    const path = url.pathname.slice(home.pathname.length);
    if (!path && ["#about", "#audio"].includes(url.hash)) {
      const key = url.hash.slice(1);
      return { key, title: { about: "About me", audio: "Audio" }[key] };
    }
    const key = path.split("/")[0];
    if (["projects", "experience", "writings", "contact", "blog"].includes(key) && path.endsWith("/"))
      return { key, title: key[0].toUpperCase() + key.slice(1) };
    return null;
  }
  function handles(url) {
    return root.isConnected && !signal.aborted && Boolean(routeFor(url));
  }
  function paintSection(key) {
    if (key === "blog") key = "writings";
    dialog.querySelectorAll(".grove-panel-nav a").forEach((a) => {
      if (routeFor(a.href)?.key === key) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }
  function animatePanel(entering, resume = false) {
    const currentOpacity = Number(getComputedStyle(dialog).opacity);
    animation?.cancel();
    animation = dialog.animate(
      [{ opacity: entering && !resume ? 0 : currentOpacity }, { opacity: entering ? 1 : 0 }],
      { duration: reduced.matches ? 80 : entering ? 420 : 220, easing: "cubic-bezier(.16,1,.3,1)", fill: "forwards" },
    );
    return animation.finished.catch(() => {});
  }
  async function closeView() {
    const ownVersion = ++version;
    request?.abort();
    closing = true;
    depth = 0;
    dialog.inert = true;
    if (dialog.open) await animatePanel(false);
    if (signal.aborted || ownVersion !== version) return;
    animation?.cancel();
    dialog.close();
    dialog.inert = false;
    document.body.classList.remove("grove-panel-open");
    world.inert = false;
    world.dispatchEvent(new CustomEvent("gta:mode", { detail: { mode: root.dataset.mode } }));
    document.title = homeTitle;
    depth = 0;
    closing = false;
    const focus = world.hidden && returnFocus?.isConnected && !returnFocus.closest("[hidden]") ? returnFocus : root;
    focus.focus({ preventScroll: true });
  }
  function requestClose() {
    if (closing) return;
    closing = true;
    dialog.inert = true;
    if (depth > 0) history.go(-depth);
    else {
      history.replaceState(null, "", home.href);
      closeView();
    }
  }
  function bindAudio() {
    const toggle = content.querySelector("[data-theme-toggle]");
    const volume = content.querySelector("[data-theme-volume]");
    if (!toggle || !volume) return;
    toggle.textContent = audio.paused ? "Play theme" : "Pause theme";
    toggle.setAttribute("aria-pressed", String(!audio.paused));
    volume.value = Math.round(audio.volume * 100);
    volume.setAttribute("aria-valuetext", volume.value + " percent");
    toggle.addEventListener("click", () => document.querySelector(".site-player-play").click(), { signal });
    volume.addEventListener("input", () => {
      audio.volume = Number(volume.value) / 100;
      volume.setAttribute("aria-valuetext", volume.value + " percent");
      try { localStorage.setItem("gtasa.theme.volume", String(audio.volume)); } catch {}
    }, { signal });
  }
  async function open(value, { push = true } = {}) {
    const route = routeFor(value);
    if (!handles(value)) return;
    const url = new URL(value, home);
    const ownVersion = ++version;
    request?.abort();
    request = new AbortController();
    const reopening = closing;
    closing = false;
    dialog.inert = false;
    depth = history.state?.groveDepth || 0;
    if (!dialog.open) {
      returnFocus = document.activeElement;
      if (!world.hidden) world.dispatchEvent(new Event("gta:exploring"));
      world.dispatchEvent(new Event("gta:transition"));
      world.inert = true;
      world.dispatchEvent(new CustomEvent("gta:mode", { detail: { mode: "content" } }));
      document.body.classList.add("grove-panel-open");
      dialog.showModal();
      animatePanel(true);
    } else if (reopening) animatePanel(true, true);
    if (push && location.href !== url.href) {
      depth++;
      history.pushState({ grovePanel: true, groveDepth: depth }, "", url.href);
    } else if (!push) depth = history.state?.groveDepth || 0;
    currentURL = url.href;
    title.textContent = route.title;
    content.dataset.section = route.key;
    paintSection(route.key);
    content.replaceChildren();
    content.scrollTop = 0;
    content.setAttribute("aria-busy", "true");
    const loading = document.createElement("p");
    loading.textContent = "Loading " + route.title.toLowerCase() + "...";
    loading.setAttribute("role", "status");
    const loadingSheet = document.createElement("div");
    loadingSheet.className = "briefing-single";
    loadingSheet.append(loading);
    content.append(loadingSheet);
    title.focus({ preventScroll: true });
    try {
      const template = document.getElementById("grove-" + route.key);
      if (template) content.replaceChildren(template.content.cloneNode(true));
      else {
        const response = await fetch(url, { signal: request.signal });
        if (!response.ok) throw new Error("Page " + response.status);
        const doc = new DOMParser().parseFromString(await response.text(), "text/html");
        if (signal.aborted || ownVersion !== version) return;
        const main = doc.querySelector("main");
        if (!main) throw new Error("Page has no content");
        normalizeLinks(main, response.url);
        main.querySelectorAll("h2, h3").forEach((heading) => {
          const replacement = doc.createElement(heading.tagName === "H2" ? "h3" : "h4");
          for (const { name, value } of heading.attributes)
            replacement.setAttribute(name, value);
          replacement.append(...heading.childNodes);
          heading.replaceWith(replacement);
        });
        title.textContent = doc.querySelector(".menu-title")?.textContent || route.title;
        content.replaceChildren(...main.childNodes);
        const projects = content.querySelector("#project-bands");
        if (projects) await window.renderPortfolioProjects(projects);
        if (route.key === "experience") window.renderExperienceBriefing(content);
      }
      if (ownVersion !== version || signal.aborted) return;
      if (!content.querySelector(".briefing-browser")) {
        const sheet = document.createElement("article");
        sheet.className = "briefing-single";
        sheet.append(...content.childNodes);
        content.append(sheet);
      }
      bindAudio();
      document.title = "Maharsh Jani - " + title.textContent;
    } catch (error) {
      if (error.name === "AbortError" || ownVersion !== version || signal.aborted) return;
      const message = document.createElement("p");
      message.textContent = route.title + " could not load.";
      const retry = document.createElement("button");
      retry.textContent = "Try again";
      retry.addEventListener("click", () => open(currentURL, { push: false }), { once: true, signal });
      const errorSheet = document.createElement("div");
      errorSheet.className = "briefing-single";
      errorSheet.append(message, retry);
      content.replaceChildren(errorSheet);
    } finally {
      if (ownVersion === version) content.setAttribute("aria-busy", "false");
    }
  }
  function syncLocation() {
    if (!root.isConnected || signal.aborted) return false;
    if (routeFor(location.href)) {
      open(location.href, { push: false });
      return true;
    }
    if (location.pathname === home.pathname) {
      currentURL = home.href;
      closeView();
      return true;
    }
    return false;
  }
  listen(closeButton, "click", requestClose);
  listen(dialog, "cancel", (event) => { event.preventDefault(); requestClose(); });
  listen(dialog, "click", (event) => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)
      requestClose();
  });
  for (const event of ["play", "pause"])
    listen(audio, event, () => {
      const toggle = content.querySelector("[data-theme-toggle]");
      if (toggle) {
        toggle.textContent = audio.paused ? "Play theme" : "Pause theme";
        toggle.setAttribute("aria-pressed", String(!audio.paused));
      }
    });
  try {
    const stored = parseFloat(localStorage.getItem("gtasa.theme.volume"));
    audio.volume = Number.isFinite(stored) ? Math.max(0, Math.min(1, stored)) : 0.7;
  } catch { audio.volume = 0.7; }
  const api = { handles, open, syncLocation };
  window.GrovePortfolio = api;
  signal.addEventListener("abort", () => {
    ++version;
    request?.abort();
    animation?.cancel();
    if (window.GrovePortfolio === api) window.GrovePortfolio = null;
    document.body.classList.remove("grove-panel-open");
  }, { once: true });
  if (routeFor(location.href)) open(location.href, { push: false });
})();
