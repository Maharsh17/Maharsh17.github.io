/* Focused project and role briefings share native keyboard selection. */
(function () {
  const selections = window.__groveBriefingSelections ||= {};
  window.renderBriefing = function (host, entries, key) {
    if (!entries.length) {
      host.textContent = "No entries are available yet.";
      return;
    }
    const browser = document.createElement("div");
    browser.className = "briefing-browser";
    const directory = document.createElement("div");
    directory.className = "briefing-directory";
    const choices = document.createElement("div");
    choices.className = "briefing-choices";
    choices.setAttribute("role", "tablist");
    choices.setAttribute("aria-label", key === "projects" ? "Choose a project" : "Choose an experience");
    const orientation = () => choices.setAttribute("aria-orientation",
      matchMedia("(max-width:900px)").matches && !matchMedia("(max-height:550px) and (pointer:coarse)").matches
        ? "horizontal" : "vertical");
    orientation();
    choices.addEventListener("focusin", orientation);
    const detail = document.createElement("article");
    detail.className = "briefing-detail";
    detail.id = "briefing-" + key + "-detail";
    detail.setAttribute("role", "tabpanel");
    detail.tabIndex = 0;
    const buttons = entries.map((entry, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.id = "briefing-" + key + "-" + index;
      button.textContent = entry.label || entry.title;
      button.setAttribute("role", "tab");
      button.setAttribute("aria-controls", detail.id);
      button.addEventListener("click", () => select(index));
      button.addEventListener("keydown", (event) => {
        const offsets = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
        if (!(event.key in offsets) && !["Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === "Home" ? 0 : event.key === "End" ? entries.length - 1
          : (index + offsets[event.key] + entries.length) % entries.length;
        select(next);
        buttons[next].focus({ preventScroll: true });
        buttons[next].scrollIntoView({ block: "nearest", inline: "nearest" });
      });
      choices.append(button);
      return button;
    });
    function select(index) {
      const entry = entries[index];
      selections[key] = entry.id;
      buttons.forEach((button, i) => {
        button.setAttribute("aria-selected", String(i === index));
        button.tabIndex = i === index ? 0 : -1;
      });
      detail.setAttribute("aria-labelledby", buttons[index].id);
      const heading = document.createElement(host.closest("dialog") ? "h3" : "h2");
      heading.textContent = entry.title;
      detail.replaceChildren(heading);
      if (entry.subtitle) {
        const subtitle = document.createElement("p");
        subtitle.className = "briefing-subtitle";
        subtitle.textContent = entry.subtitle;
        detail.append(subtitle);
      }
      detail.append(entry.content());
      detail.scrollTop = 0;
    }
    directory.append(choices);
    browser.append(directory, detail);
    host.replaceChildren(browser);
    select(Math.max(0, entries.findIndex((entry) => entry.id === selections[key])));
  };

  function renderContentBriefing(host, key) {
    if (!host) return;
    const articles = [...host.querySelectorAll(".portfolio-entry")];
    const intro = host.querySelector(".portfolio-intro")?.cloneNode(true);
    const resume = host.querySelector('[data-resume-link]')?.cloneNode(true);
    const entries = articles.map((article) => ({
      id: article.dataset.id,
      label: article.dataset.label,
      title: article.querySelector(".site-role-head h2, .site-role-head h3").textContent,
      subtitle: article.querySelector(".site-role-meta").textContent,
      content() {
        const copy = article.querySelector(".portfolio-entry-body").cloneNode(true);
        copy.className = key === "projects" ? "briefing-project-copy" : "briefing-role-copy";
        return copy;
      },
    }));
    window.renderBriefing(host, entries, key);
    if (intro) (host.querySelector(".briefing-directory") || host).prepend(intro);
    if (resume && !host.closest("dialog") && entries.length) {
      resume.className = "portfolio-text-link";
      host.querySelector(".briefing-directory").append(resume);
    }
  }
  window.renderPortfolioProjects = (host) => renderContentBriefing(host, "projects");
  window.renderExperienceBriefing = (host) => renderContentBriefing(host, "experience");
  const projects = document.getElementById("project-bands");
  if (projects) window.renderPortfolioProjects(projects);
  if (document.body.classList.contains("portfolio-page") && document.body.dataset.section === "missions")
    window.renderExperienceBriefing(document.querySelector("main"));
})();
