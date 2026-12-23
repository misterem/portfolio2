import { track } from "./drag";
import { calm } from "./layout";
import { mountProjectView } from "./project-view";
import { scale } from "./scale";

/** Sizes here are for a laptop, and grow with the screen. */
interface Shape {
  width: number;
  height?: number;
  /** Starting position as a share of the screen. Projects open near the middle. */
  at?: [number, number];
  minWidth?: number;
}

const PAGES: Record<string, Shape> = {
  about: { width: 310, at: [0.12, 0.12] },
  finder: { width: 680, height: 400, at: [0.33, 0.17] },
  resume: { width: 640, height: 760, at: [0.28, 0.09] },
};
const PROJECTS: Record<string, Shape> = {
  website: { width: 1000, height: 690 },
  "web app": { width: 800, height: 590 },
  picture: { width: 800, height: 590 },
  report: { width: 760, height: 690 },
  "random-walker": { width: 820, height: 625, minWidth: 520 },
};
const BAR = 28;
const DOCK = 80; // height of the Dock and the gap below it
const REACH = 90; // pixels of a window that always stay on screen

interface Win {
  id: string;
  el: HTMLElement;
  name: string;
  opener: HTMLElement | null;
  cleanup: () => void;
}

const desktop = document.querySelector<HTMLElement>("#desktop")!;
const layer = document.querySelector<HTMLElement>("#windows")!;
const dock = document.querySelector<HTMLElement>("#dock")!;
const appName = document.querySelector<HTMLElement>("#bar .app")!;
const open = new Map<string, Win>();
const listeners: ((id: string | null) => void)[] = [];
let front: string | null = null;
let top = 10;
let cascade = 0;

const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(v, max));
const isMinimized = (w: Win) => w.el.hidden;
const minimizedIcon = (id: string) =>
  dock.querySelector<HTMLElement>(`[data-minimized="${id}"]`);

export const frontId = () => front;
export const onFrontChange = (fn: (id: string | null) => void) =>
  void listeners.push(fn);

/** A copy of the icon for a project or page, for the Dock and search. */
export function iconFor(id: string): HTMLElement {
  const source =
    desktop.querySelector(`#desktop-icons [data-open="${id}"] .art`) ??
    dock.querySelector(`[data-open="${id}"] .art`);
  const icon = source!.cloneNode(true) as HTMLElement;
  icon.classList.remove("alias");
  return icon;
}

export function focusWindow(id: string | null) {
  for (const w of open.values()) w.el.classList.toggle("front", w.id === id);
  const w = id ? open.get(id) : undefined;
  if (w) w.el.style.zIndex = String(++top);
  appName.textContent = w?.el.dataset.app ?? "Finder";
  if (front === id) return;
  front = id;
  listeners.forEach((fn) => fn(id));
}

function focusNext() {
  const [next] = [...open.values()]
    .filter((w) => !isMinimized(w))
    .sort((a, b) => +b.el.style.zIndex - +a.el.style.zIndex);
  focusWindow(next?.id ?? null);
}

export function openWindow(id: string) {
  const existing = open.get(id);
  if (existing) {
    if (isMinimized(existing)) restore(existing);
    focusWindow(id);
    return;
  }
  const template = document.querySelector<HTMLTemplateElement>(
    `#view-${CSS.escape(id)}`,
  );
  if (!template) return;

  const el = document.createElement("article");
  el.className = "win";
  el.id = `win-${id}`;
  el.tabIndex = -1;
  Object.assign(el.dataset, template.dataset);
  const name = template.dataset.name!;
  el.setAttribute("aria-label", name);
  el.append(template.content.cloneNode(true));

  const { type = "", demo = "" } = template.dataset;
  const isProject = "project" in template.dataset;
  const shape = PAGES[id] ?? PROJECTS[demo] ?? PROJECTS[type];
  place(el, shape);

  const opener = document.activeElement as HTMLElement | null;
  const w: Win = { id, el, name, opener, cleanup: () => {} };
  open.set(id, w);
  wire(w);
  if (shape.height) addHandles(w, shape.minWidth ?? 400);
  if (isProject) w.cleanup = mountProjectView(el);
  if (id === "finder") {
    dock.querySelector('[data-open="finder"]')!.classList.add("on");
    wireFolders(el);
  }

  focusWindow(id);
  if (!calm())
    el.animate(
      [
        { transform: "scale(.9)", opacity: 0 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 170, easing: "ease-out" },
    );
  // Keyboard users continue inside the window they just opened.
  if (opener?.matches(":focus-visible")) el.focus();
}

function place(el: HTMLElement, shape: Shape) {
  const { innerWidth: W, innerHeight: H } = window;
  const s = scale();
  const width = Math.min(W - 24 * s, shape.width * s);
  el.style.width = `${width}px`;
  if (shape.height)
    el.style.height = `${Math.max(240 * s, Math.min(H - 140 * s, shape.height * s))}px`;
  layer.append(el);
  const step = (cascade++ % 5) * 24 * s;
  const x = shape.at ? W * shape.at[0] : (W - width) / 2 - 40 * s + step;
  const y = shape.at ? H * shape.at[1] : H * 0.045 + step;
  el.style.left = `${Math.round(Math.max(8 * s, Math.min(x, W - width - (W > 1250 * s ? 116 : 8) * s)))}px`;
  el.style.top = `${Math.round(Math.max(36 * s, Math.min(y, H - el.offsetHeight - 88 * s)))}px`;
}

function wire(w: Win) {
  const { el } = w;
  const button = (name: string) =>
    el.querySelector<HTMLElement>(`.lights .${name}`)!;
  const fixedSize = w.id === "about";
  const zoom = () => {
    el.classList.toggle("max");
    bringBack(el);
  };
  el.addEventListener("pointerdown", () => focusWindow(w.id));
  el.addEventListener("focusin", () => {
    if (front !== w.id) focusWindow(w.id);
  });
  button("x").addEventListener("click", () => closeWindow(w.id));
  button("m").addEventListener("click", () => minimize(w));
  button("z").addEventListener("click", zoom);
  button("z").toggleAttribute("disabled", fixedSize);

  for (const bar of el.querySelectorAll<HTMLElement>(".tb, .finder > aside")) {
    bar.addEventListener("dblclick", (e) => {
      if (!(e.target as Element).closest("button, a") && !fixedSize) zoom();
    });
    let left = 0;
    let topEdge = 0;
    track(bar, {
      start() {
        if (el.classList.contains("max")) return false;
        left = el.offsetLeft;
        topEdge = el.offsetTop;
        return true;
      },
      move: (dx, dy) => moveTo(el, left + dx, topEdge + dy),
    });
  }
}

/** Finder's sidebar: show one folder, or all projects. */
function wireFolders(el: HTMLElement) {
  const folders = [...el.querySelectorAll<HTMLElement>("[data-folder]")];
  for (const folder of folders)
    folder.addEventListener("click", () => {
      for (const f of folders)
        f.setAttribute("aria-pressed", String(f === folder));
      el.querySelector("section .name b")!.textContent =
        folder.textContent!.trim();
      for (const icon of el.querySelectorAll<HTMLElement>(".grid .ic"))
        icon.hidden =
          !!folder.dataset.folder && icon.dataset.in !== folder.dataset.folder;
    });
}

/** Moves a window, keeping enough of its title bar in view, above the Dock, to grab. */
function moveTo(el: HTMLElement, x: number, y: number) {
  const bar = el.querySelector<HTMLElement>(".tb")!.offsetHeight;
  const s = scale();
  const reach = REACH * s;
  el.style.left = `${clamp(x, reach - el.offsetWidth, innerWidth - reach)}px`;
  el.style.top = `${clamp(y, BAR * s, innerHeight - DOCK * s - bar)}px`;
}

/** Returns a window to view after the browser got smaller. */
function bringBack(el: HTMLElement) {
  if (el.hidden || el.classList.contains("max")) return;
  // A size set by hand can now be larger than the browser.
  if (el.offsetWidth > innerWidth - 16) el.style.width = `${innerWidth - 16}px`;
  moveTo(el, el.offsetLeft, el.offsetTop);
}

function addHandles(w: Win, laptopMinWidth: number) {
  const { el } = w;
  for (const side of ["n", "s", "w", "e", "nw", "ne", "sw", "se"]) {
    const handle = document.createElement("div");
    handle.className = `rz ${side}`;
    el.append(handle);
    let from: DOMRect;
    let minWidth = 0;
    let minHeight = 0;
    track(handle, {
      start(e) {
        e.preventDefault();
        from = el.getBoundingClientRect();
        minWidth = laptopMinWidth * scale();
        minHeight = 240 * scale();
        el.style.maxWidth = el.style.maxHeight = "none";
        return true;
      },
      move(dx, dy) {
        let { left, top: y, width, height } = from;
        if (side.includes("e")) width = Math.max(minWidth, from.width + dx);
        if (side.includes("s"))
          height = clamp(
            from.height + dy,
            minHeight,
            Math.max(minHeight, innerHeight - 4 - from.top),
          );
        if (side.includes("w")) {
          width = Math.max(minWidth, from.width - dx);
          left = from.right - width;
        }
        if (side.includes("n")) {
          height = Math.max(
            minHeight,
            Math.min(from.bottom - BAR * scale(), from.height - dy),
          );
          y = from.bottom - height;
        }
        Object.assign(el.style, {
          left: `${left}px`,
          top: `${y}px`,
          width: `${width}px`,
          height: `${height}px`,
        });
      },
    });
  }
}

/** Shrinks a window into its place in the Dock, or back out of it. */
function fly(w: Win, target: HTMLElement, back: boolean): Promise<unknown> {
  if (calm()) return Promise.resolve();
  const from = w.el.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const x = to.left + to.width / 2 - (from.left + from.width / 2);
  const y = to.top + to.height / 2 - (from.top + from.height / 2);
  const frames = [
    { transform: "none", opacity: 1 },
    { transform: `translate(${x}px, ${y}px) scale(.07)`, opacity: 0.3 },
  ];
  return w.el
    .animate(back ? frames.reverse() : frames, {
      duration: 300,
      easing: "cubic-bezier(.5,0,.6,1)",
    })
    .finished.catch(() => {});
}

function minimize(w: Win) {
  if (minimizedIcon(w.id)) return;
  if (!dock.querySelector("[data-minimized]"))
    dock.append(document.createElement("hr"));
  const item = document.createElement("button");
  item.className = "dk";
  item.dataset.minimized = w.id;
  item.setAttribute("aria-label", w.name);
  const tip = document.createElement("span");
  tip.className = "tip";
  tip.textContent = w.name;
  item.append(iconFor(w.id), tip);
  item.addEventListener("click", () => openWindow(w.id));
  dock.append(item);
  fly(w, item, false).then(() => {
    // It may have been closed or restored while shrinking.
    if (!item.isConnected) return;
    w.el.hidden = true;
    if (front === w.id) focusNext();
  });
}

function removeFromDock(id: string) {
  minimizedIcon(id)?.remove();
  if (
    !dock.querySelector("[data-minimized]") &&
    dock.lastElementChild?.matches("hr")
  )
    dock.lastElementChild.remove();
}

function restore(w: Win) {
  w.el.hidden = false;
  bringBack(w.el);
  const item = minimizedIcon(w.id);
  if (item) fly(w, item, true);
  removeFromDock(w.id);
}

export function closeWindow(id: string) {
  const w = open.get(id);
  if (!w) return;
  w.cleanup();
  w.el.remove();
  open.delete(id);
  removeFromDock(id);
  if (id === "finder")
    dock.querySelector('[data-open="finder"]')!.classList.remove("on");
  if (front === id) focusNext();
  if (w.opener?.isConnected) w.opener.focus({ preventScroll: true });
}

export function closeAll() {
  for (const id of [...open.keys()]) closeWindow(id);
}

export function initWindows() {
  desktop.addEventListener("click", (e) => {
    const target = e.target as Element;
    const opener = target.closest<HTMLElement>("[data-open]");
    for (const icon of desktop.querySelectorAll(".ic"))
      icon.classList.toggle("sel", icon === opener);
    if (opener) openWindow(opener.dataset.open!);
    else if (target === desktop || target === layer) focusWindow(null);
  });

  // A click inside an embedded site only shows up as the page losing focus.
  window.addEventListener("blur", () =>
    setTimeout(() => {
      const el = document.activeElement;
      const w = el?.tagName === "IFRAME" && el.closest<HTMLElement>(".win");
      if (w) focusWindow(w.id.slice("win-".length));
    }),
  );

  let last = scale();
  window.addEventListener("resize", () => {
    const change = scale() / last;
    last = scale();
    for (const { el } of open.values()) {
      if (change !== 1) {
        for (const side of ["left", "top", "width", "height"] as const)
          if (el.style[side])
            el.style[side] = `${parseFloat(el.style[side]) * change}px`;
      }
      bringBack(el);
    }
  });
}
