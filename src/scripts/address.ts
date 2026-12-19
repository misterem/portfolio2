import { isPhone, phoneQuery } from "./layout";
import {
  closeAllScreens,
  closeScreen,
  initPhone,
  openScreen,
  screenIds,
  topScreen,
} from "./phone";
import { closeAll, frontId, onFrontChange, openWindow } from "./windows";

/** What the phone has open at a step in the browser's history, bottom to top. */
interface Step {
  screens: string[];
}

// Steps of this page only. Unlike history.back(), it skips steps made inside embedded sites.
interface Navigation {
  canGoBack: boolean;
  back(): { finished: Promise<unknown> };
}
const navigation = (window as { navigation?: Navigation }).navigation;

const view = (id: string) => document.getElementById(`view-${id}`);
const isProject = (id: string | null): id is string =>
  !!id && "project" in (view(id)?.dataset ?? {});
const urlFor = (id: string | undefined) =>
  location.pathname + location.search + (id ? `#${id}` : "");

/** The project or page named in the address, if there is one. */
function linkedId(): string | null {
  const id = location.hash.slice(1);
  return isProject(id) || id === "resume" || id === "about" ? id : null;
}

function record(how: "pushState" | "replaceState", screens: string[]) {
  const step: Step = { screens };
  history[how](step, "", urlFor(screens.at(-1)));
}

/** Opens and closes screens until exactly these are open. */
function showScreens(wanted: string[]) {
  while (screenIds().some((id, i) => id !== wanted[i])) closeScreen();
  for (const id of wanted.slice(screenIds().length)) openScreen(id);
}

/** Starts the phone at home with one project on top, so Back leads home. */
function startPhoneAt(id: string | null) {
  record("replaceState", []);
  if (!id) return;
  openScreen(id);
  record("pushState", [id]);
}

let goingBack = false;
function back() {
  if (goingBack || !topScreen()) return;
  if (navigation?.canGoBack) {
    goingBack = true;
    navigation
      .back()
      .finished.catch(() => {})
      .finally(() => (goingBack = false));
  } else {
    closeScreen();
    record("replaceState", screenIds());
  }
}

function onHistoryStep(e: PopStateEvent) {
  const id = linkedId();
  if (!isPhone()) {
    if (id) openWindow(id);
    return;
  }
  const step = e.state as Step | null;
  if (step) return showScreens(step.screens);
  // No step of ours: someone changed the address by hand.
  closeAllScreens();
  startPhoneAt(id);
}

function onLayoutChange() {
  if (isPhone()) {
    const id = frontId();
    closeAll();
    startPhoneAt(isProject(id) || id === "resume" ? id : null);
  } else {
    const id = topScreen();
    closeAllScreens();
    startDesktopAt(id);
  }
}

function startDesktopAt(id: string | null) {
  openWindow("about");
  if (id) openWindow(id);
}

/** Keeps the address on what's open, and makes the phone's Back button close it. */
export function initAddress() {
  initPhone({
    open(id, opener) {
      openScreen(id, opener);
      record("pushState", screenIds());
    },
    back,
  });
  onFrontChange((id) => {
    // On the desktop the address is only a label, so it never adds a history step.
    if (!isPhone())
      history.replaceState(null, "", urlFor(isProject(id) ? id : undefined));
  });
  window.addEventListener("popstate", onHistoryStep);
  phoneQuery.addEventListener("change", onLayoutChange);

  const id = linkedId();
  const step = history.state as Step | null;
  if (!isPhone()) startDesktopAt(id);
  else if (step?.screens) showScreens(step.screens.filter(view));
  else startPhoneAt(id);
}
