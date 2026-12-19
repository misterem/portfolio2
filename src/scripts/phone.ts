import { calm } from "./layout";
import { mountProjectView } from "./project-view";

interface Screen {
  id: string;
  el: HTMLElement;
  opener?: HTMLElement;
  cleanup: () => void;
}

const phone = document.querySelector<HTMLElement>("#phone")!;
const home = document.querySelector<HTMLElement>("#phone-home")!;
const stack: Screen[] = [];
let goBack = closeScreen;

const ARROW = `<svg viewBox="0 0 11 19" aria-hidden="true"><path d="M9.5 1.500L2 9.500l7.500 8" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const templateFor = (id: string) =>
  document.querySelector<HTMLTemplateElement>(
    `#view-${CSS.escape(id)}-phone`,
  ) ?? document.querySelector<HTMLTemplateElement>(`#view-${CSS.escape(id)}`);

/** What's open, bottom to top. */
export const screenIds = () => stack.map((s) => s.id);
export const topScreen = () => stack.at(-1)?.id ?? null;

/** Rearranges a window's parts for a phone: the buttons move to the bottom. */
function arrange(content: DocumentFragment, type?: string) {
  const bar = content.querySelector(".tb");
  if (!bar) return;
  const buttons = document.createElement("footer");
  buttons.className = "act";
  buttons.append(...(content.querySelector(".actions")?.children ?? []));
  buttons.append(bar.querySelector(".go")!);

  const stage = content.querySelector(".stage")!;
  const tabs = bar.querySelector(".seg");
  if (tabs) stage.before(tabs);
  const about = content.querySelector(".foot p");
  if (
    about &&
    (type === "web app" || type === "picture") &&
    stage.children.length
  ) {
    about.className = "say";
    stage.append(about);
  }
  bar.remove();
  content.querySelector(".foot")?.remove();
  content.append(buttons);
}

export function openScreen(id: string, opener?: HTMLElement) {
  const template = templateFor(id);
  if (!template || topScreen() === id) return;
  const name = template.dataset.name!;

  const el = document.createElement("section");
  el.className = "view";
  el.id = `screen-${id}`;
  el.role = "dialog";
  el.setAttribute("aria-label", name);
  Object.assign(el.dataset, template.dataset);

  const nav = document.createElement("header");
  nav.className = "nav";
  nav.innerHTML = `<button data-back>${ARROW}<span></span></button><b></b><span></span>`;
  nav.querySelector("button span")!.textContent = stack.length
    ? "Back"
    : "Home";
  nav.querySelector("b")!.textContent = name;
  const back = nav.querySelector("button")!;
  back.addEventListener("click", () => goBack());

  const content = template.content.cloneNode(true) as DocumentFragment;
  arrange(content, template.dataset.type);
  el.append(nav, content);

  const below = stack.at(-1)?.el ?? home;
  phone.append(el);
  below.inert = true;
  home.classList.add("back");
  stack.push({
    id,
    el,
    opener,
    cleanup: "project" in template.dataset ? mountProjectView(el) : () => {},
  });
  back.focus({ preventScroll: true });

  if (calm()) return;
  const from = opener?.getBoundingClientRect();
  if (from)
    el.style.transformOrigin = `${from.left + from.width / 2}px ${from.top + from.height / 2}px`;
  el.animate(
    [
      { transform: "scale(.15)", opacity: 0, borderRadius: "60px" },
      { transform: "none", opacity: 1, borderRadius: "0px" },
    ],
    { duration: 260, easing: "cubic-bezier(.2,.8,.3,1)" },
  );
}

export function closeScreen() {
  const screen = stack.pop();
  if (!screen) return;
  const { el, opener, cleanup } = screen;
  cleanup();
  const below = stack.at(-1)?.el ?? home;
  below.inert = false;
  if (!stack.length) home.classList.remove("back");
  if (opener?.isConnected) opener.focus({ preventScroll: true });

  if (calm()) return el.remove();
  // It no longer counts as open, so it must not catch taps while it shrinks.
  el.inert = true;
  el.style.pointerEvents = "none";
  el.removeAttribute("id");
  el.animate(
    [
      { transform: "none", opacity: 1 },
      { transform: "scale(.15)", opacity: 0 },
    ],
    { duration: 200, easing: "cubic-bezier(.4,0,.8,.4)", fill: "forwards" },
  ).finished.finally(() => el.remove());
}

export function closeAllScreens() {
  while (stack.length) closeScreen();
}

interface PhoneActions {
  open(id: string, opener: HTMLElement): void;
  back(): void;
}

/** Taps and Home or Back buttons go through these, so the address can follow along. */
export function initPhone({ open, back }: PhoneActions) {
  goBack = back;
  phone.addEventListener("click", (e) => {
    const opener = (e.target as Element).closest<HTMLElement>("[data-open]");
    if (opener) open(opener.dataset.open!, opener);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && stack.length) goBack();
  });
}
