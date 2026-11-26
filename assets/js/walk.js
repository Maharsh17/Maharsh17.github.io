/* A classic entry point also runs after the site's music-preserving navigation. */
(function () {
  const world = document.getElementById("gta-world"),
    controller = window.__gtaHomeController;
  if (!world || !controller) return;
  const base = document.currentScript.src;
  Promise.all([
    import(new URL("../lib/gta-engine.js", base).href),
    import(new URL("./grove.js", base).href),
  ])
    .then(([engine, game]) => {
      if (!controller.signal.aborted)
        return game.mountGrove(engine, world, controller.signal, base);
    })
    .catch((error) => {
      if (controller.signal.aborted) return;
      console.error(error);
      world.dispatchEvent(
        new CustomEvent("gta:ready", { detail: { available: false } }),
      );
      document.getElementById("gta-mission-hint").textContent =
        "Use the portfolio links to explore.";
    });
})();
