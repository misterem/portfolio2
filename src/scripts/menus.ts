import { isDark, onThemeChange, setTheme } from "./theme";
import { closeAll } from "./windows";

const buttons = [...document.querySelectorAll<HTMLElement>("#bar [data-menu]")];
const menuOf = (button: HTMLElement) =>
  document.getElementById(button.dataset.menu!)!;
const itemsOf = (menu: HTMLElement) => [
  ...menu.querySelectorAll<HTMLElement>("button, a"),
];
let current: HTMLElement | null = null;

function show(button: HTMLElement) {
  closeMenus();
  const menu = menuOf(button);
  if (menu.id !== "menu-control") menu.style.left = `${button.offsetLeft}px`;
  menu.classList.add("open");
  button.setAttribute("aria-expanded", "true");
  current = button;
}

export function closeMenus() {
  if (!current) return;
  menuOf(current).classList.remove("open");
  current.setAttribute("aria-expanded", "false");
  current = null;
}

function onKey(e: KeyboardEvent) {
  if (!current) return;
  const button = current;
  if (e.key === "Escape") {
    closeMenus();
    button.focus();
  } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    const items = itemsOf(menuOf(button));
    if (!items.length) return;
    const at = items.indexOf(document.activeElement as HTMLElement);
    const step = e.key === "ArrowDown" ? 1 : -1;
    const next = at < 0 && step < 0 ? items.length - 1 : at + step;
    items[(next + items.length) % items.length].focus();
  } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    const step = e.key === "ArrowRight" ? 1 : -1;
    const next =
      buttons[
        (buttons.indexOf(button) + step + buttons.length) % buttons.length
      ];
    show(next);
    (itemsOf(menuOf(next))[0] ?? next).focus();
  } else return;
  e.preventDefault();
}

export function initMenus() {
  for (const button of buttons) {
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-controls", button.dataset.menu!);
    button.addEventListener("click", (e) => {
      if (current === button) return closeMenus();
      show(button);
      // A click without a mouse comes from the keyboard: move into the menu.
      if (e.detail === 0) itemsOf(menuOf(button))[0]?.focus();
    });
    button.addEventListener("pointerenter", () => {
      if (current && current !== button) show(button);
    });
  }

  document.addEventListener("click", (e) => {
    const target = e.target as Element;
    // Text in a menu can be read and the switch used without the menu closing.
    if (!target.closest("[data-menu], .info, #dark-mode")) closeMenus();
  });
  window.addEventListener("blur", closeMenus);
  document.addEventListener("keydown", onKey);
  document
    .querySelector("[data-close-all]")!
    .addEventListener("click", closeAll);

  const toggle = document.querySelector<HTMLElement>("#dark-mode")!;
  const label = () => {
    toggle.setAttribute("aria-checked", String(isDark()));
    toggle.querySelector("span")!.textContent =
      `Dark mode: ${isDark() ? "on" : "off"}`;
  };
  toggle.addEventListener("click", () => setTheme(isDark() ? "light" : "dark"));
  onThemeChange(label);
  label();
}
