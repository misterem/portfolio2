import { initDock } from "./dock";
import { isPhone } from "./layout";
import { initMenus } from "./menus";
import { closeScreen, initPhone, openScreen } from "./phone";
import { initSearch } from "./search";
import { initTheme, isDark, onThemeChange } from "./theme";
import { drawWallpaper } from "./wallpaper";
import { initWindows, openWindow } from "./windows";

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

initTheme();
initWindows();
initMenus();
initSearch();
initDock();
initPhone({ open: openScreen, back: closeScreen });
if (!isPhone()) openWindow("about");
