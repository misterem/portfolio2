import { closeMenus } from "./menus";
import { iconFor, openWindow } from "./windows";

interface Item {
  id: string;
  name: string;
  words: string;
}

const box = document.querySelector<HTMLElement>("#search")!;
const input = box.querySelector("input")!;
const list = box.querySelector("ul")!;
const button = document.querySelector<HTMLElement>("#search-button")!;

/** Projects first, then Max's pages. Each is found by its name or its one line. */
const items: Item[] = [
  ...document.querySelectorAll<HTMLTemplateElement>("template[data-project]"),
  ...["about", "resume", "finder"].map(
    (id) => document.querySelector<HTMLTemplateElement>(`#view-${id}`)!,
  ),
].map((t) => {
  const id = t.id.slice("view-".length);
  const about = t.content.querySelector(".foot p")?.textContent ?? "";
  const extra: Record<string, string> = {
    resume: "resume cv experience education skills",
    finder: "all projects",
  };
  const name = t.dataset.name!;
  return {
    id,
    name,
    words: `${name} ${about} ${extra[id] ?? ""}`.toLowerCase(),
  };
});

let hits: Item[] = [];
let chosen = 0;
let opener: HTMLElement | null = null;

function draw() {
  list.replaceChildren(
    ...hits.map(({ id, name }, i) => {
      const li = document.createElement("li");
      li.id = `search-${id}`;
      li.role = "option";
      li.ariaSelected = String(i === chosen);
      li.append(iconFor(id), name);
      li.addEventListener("click", () => choose(id));
      return li;
    }),
  );
  input.setAttribute("aria-expanded", String(hits.length > 0));
  input.setAttribute(
    "aria-activedescendant",
    hits.length ? `search-${hits[chosen].id}` : "",
  );
}

function choose(id: string) {
  hide();
  openWindow(id);
}

function show() {
  closeMenus();
  opener = document.activeElement as HTMLElement | null;
  box.hidden = false;
  input.value = "";
  hits = [];
  draw();
  input.focus();
}

function hide() {
  if (box.hidden) return;
  box.hidden = true;
  opener?.focus({ preventScroll: true });
}

export function initSearch() {
  button.addEventListener("click", () => (box.hidden ? show() : hide()));

  input.addEventListener("input", () => {
    const query = input.value.trim().toLowerCase();
    hits = query
      ? items.filter((i) => i.words.includes(query)).slice(0, 6)
      : [];
    chosen = 0;
    draw();
  });

  input.addEventListener("keydown", (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step && hits.length) {
      e.preventDefault();
      chosen = (chosen + step + hits.length) % hits.length;
      draw();
    } else if (e.key === "Enter" && hits.length) choose(hits[chosen].id);
  });

  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (box.hidden) show();
      else hide();
    } else if (e.key === "Escape") hide();
  });
  document.addEventListener("pointerdown", (e) => {
    if (!(e.target as Element).closest("#search, #search-button")) hide();
  });
  window.addEventListener("blur", hide);
}
