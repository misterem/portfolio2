import type { Demo } from "../lib/projects";
import { demos } from "./demos";

function frame(src: string, title: string) {
  const el = document.createElement("iframe");
  el.title = title;
  el.allow = "camera; fullscreen; clipboard-write; identity-credentials-get";
  el.referrerPolicy = "strict-origin-when-cross-origin";
  el.src = src;
  return el;
}

/** Brings a copy of a project's view to life. Returns a function that cleans it up. */
export function mountProjectView(root: HTMLElement): () => void {
  const { name = "", demo } = root.dataset;
  const stage = root.querySelector<HTMLElement>(".stage")!;
  const strip = root.querySelector<HTMLElement>(".strip")!;
  const preview = strip.innerHTML;
  const pages = root.querySelector<HTMLTemplateElement>("template[data-pages]");
  let cleanup = () => {};
  let version = 0;

  function setStrip(label: string, note: string) {
    strip.querySelector("b")!.textContent = label;
    strip.querySelector("span")!.textContent = note;
    strip.classList.add("live");
  }

  function clear() {
    version++;
    cleanup();
    cleanup = () => {};
    stage.replaceChildren();
    stage.scrollTop = 0;
  }

  function showPages() {
    clear();
    stage.classList.add("paper");
    stage.append(pages!.content.cloneNode(true));
  }

  async function showDemo() {
    clear();
    stage.classList.remove("paper");
    const current = version;
    const loaded = await demos[demo as Demo]().catch(() => null);
    // The window may have closed, or switched tabs, while the demo loaded.
    if (current !== version) return;
    if (loaded) cleanup = loaded.mount(stage);
    else {
      const message = document.createElement("p");
      message.className = "failed";
      message.role = "status";
      message.textContent =
        "This demo could not load. Reload the page, or use the blue button.";
      stage.append(message);
    }
  }

  if (stage.dataset.src) stage.append(frame(stage.dataset.src, name));
  else if (demo) showDemo();
  else if (pages) showPages();

  const run = root.querySelector<HTMLElement>("[data-run]");
  run?.addEventListener("click", () => {
    stage.replaceChildren(frame(run.dataset.run!, name));
    run.remove();
    setStrip(
      "Live app",
      "This is the full app, running in a small window. It can take a minute to wake up.",
    );
  });

  const tabs = [...root.querySelectorAll<HTMLElement>("[role=tab]")];
  function select(tab: HTMLElement) {
    if (tab.getAttribute("aria-selected") === "true") return;
    for (const t of tabs) {
      t.setAttribute("aria-selected", String(t === tab));
      t.tabIndex = t === tab ? 0 : -1;
    }
    if (tab.dataset.tab === "pages") {
      showPages();
      setStrip(
        "Full report",
        `This is the complete report, all ${pages!.dataset.pages} pages.`,
      );
    } else {
      showDemo();
      strip.innerHTML = preview;
      strip.classList.remove("live");
    }
  }
  for (const [i, tab] of tabs.entries()) {
    tab.addEventListener("click", () => select(tab));
    tab.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const next = tabs[(i + 1) % tabs.length];
      next.focus();
      select(next);
    });
  }

  return () => {
    version++;
    cleanup();
  };
}
