import { initAddress } from "./address";
import { initDock } from "./dock";
import { initMenus } from "./menus";
import { initScale } from "./scale";
import { initSearch } from "./search";
import { initTheme, isDark, onThemeChange } from "./theme";
import { drawWallpaper } from "./wallpaper";
import { initWindows } from "./windows";

const wallpaper = document.querySelector<HTMLCanvasElement>("#wallpaper")!;
const paint = () => drawWallpaper(wallpaper, isDark());
new ResizeObserver(paint).observe(wallpaper);
onThemeChange(paint);

const clock = document.querySelector<HTMLElement>("#clock")!;
function tick() {
  const now = new Date();
  const day = now.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const time = now.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
  clock.textContent = `${day.replace(",", "")} ${time}`;
  setTimeout(tick, 60_000 - (now.getTime() % 60_000));
}
tick();

initScale();
initTheme();
initWindows();
initMenus();
initSearch();
initDock();
initAddress();
