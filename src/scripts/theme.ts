export type Mode = "light" | "dark";

const root = document.documentElement;
const system = matchMedia("(prefers-color-scheme: dark)");
const listeners: (() => void)[] = [];

// Storage can be blocked, as in some private windows. Then the choice just isn't remembered.
function savedMode(): string | null {
  try {
    return localStorage.getItem("mode");
  } catch {
    return null;
  }
}

export const isDark = () => root.dataset.mode === "dark";
export const onThemeChange = (fn: () => void) => void listeners.push(fn);

function apply(mode: Mode) {
  root.dataset.mode = mode;
  listeners.forEach((fn) => fn());
}

/** The visitor's own choice, remembered for next time. */
export function setTheme(mode: Mode) {
  try {
    localStorage.setItem("mode", mode);
  } catch {}
  apply(mode);
}

/** Follow the device until the visitor makes a choice. The page's head sets the first mode. */
export function initTheme() {
  system.addEventListener("change", () => {
    if (!savedMode()) apply(system.matches ? "dark" : "light");
  });
}
