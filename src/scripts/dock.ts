import { scale as screenScale } from "./scale";

const SPREAD = 130; // how far from the mouse icons still grow, in pixels
const GROWTH = 0.55;

/** Dock icons grow as the mouse gets close. */
export function initDock() {
  const dock = document.querySelector<HTMLElement>("#dock")!;
  const icons = () => dock.querySelectorAll<HTMLElement>(".dk");

  dock.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const spread = SPREAD * screenScale();
    for (const icon of icons()) {
      const { left, width } = icon.getBoundingClientRect();
      const distance = Math.abs(e.clientX - left - width / 2);
      const scale =
        distance < spread
          ? 1 + GROWTH * Math.cos(((distance / spread) * Math.PI) / 2)
          : 1;
      icon.style.setProperty("--s", String(scale));
    }
  });
  dock.addEventListener("pointerleave", () => {
    for (const icon of icons()) icon.style.removeProperty("--s");
  });
}
