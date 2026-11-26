/* One project list serves standalone pages and the Grove Street panel. */
(function () {
  const base = document.currentScript.src;
  const bands = ["research software", "research work", "personal"];

  window.renderPortfolioProjects = async function (host) {
    if (!host) return;
    host.setAttribute("aria-busy", "true");
    try {
      const response = await fetch(new URL("../data/overrides.json", base));
      if (!response.ok) throw new Error("Projects " + response.status);
      const data = await response.json();
      const entries = bands.flatMap((band) => Object.entries(data)
          .filter(([, project]) => project.category === band)
          .sort((a, b) => (a[1].order || 99) - (b[1].order || 99)))
        .map(([key, project]) => ({
          id: key,
          label: project.navLabel,
          title: project.slotName,
          subtitle: project.context || { "research software": "Research software", "research work": "Research", personal: "Independent project" }[project.category],
          content() {
            const fragment = document.createDocumentFragment();
            const description = document.createElement("p");
            description.textContent = project.blurb || project.line;
            fragment.append(description);
            if (!project.noRepo && !project.private && key.includes("/")) {
              const repository = document.createElement("a");
              repository.className = "portfolio-text-link";
              repository.href = "https://github.com/" + key;
              repository.target = "_blank";
              repository.rel = "noopener";
              repository.textContent = "Open repository";
              fragment.append(repository);
            }
            return fragment;
          },
        }));
      window.renderBriefing(host, entries, "projects");
    } catch {
      const message = document.createElement("p");
      message.textContent = "Projects could not load.";
      const retry = document.createElement("button");
      retry.textContent = "Try again";
      retry.addEventListener("click", () => window.renderPortfolioProjects(host), { once: true });
      host.replaceChildren(message, retry);
    } finally {
      host.setAttribute("aria-busy", "false");
    }
  };
  window.renderPortfolioProjects(document.getElementById("project-bands"));
})();
