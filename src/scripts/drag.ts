const CONTROLS = "button, a, input, select, label, textarea";

interface TrackOptions {
  /** Called on press. Return false to ignore it. */
  start(e: PointerEvent): boolean;
  /** Distance from where the press began. */
  move(dx: number, dy: number, e: PointerEvent): void;
  end?(): void;
}

/**
 * Follows the mouse or a finger from press to release. All dragging goes through here.
 * Presses on controls are ignored, and a release the browser missed still ends the drag.
 */
export function track(el: HTMLElement, { start, move, end }: TrackOptions) {
  el.addEventListener("pointerdown", (down) => {
    if (down.button !== 0 || !down.isPrimary) return;
    const control = (down.target as Element).closest(CONTROLS);
    if (control && el.contains(control)) return;
    if (!start(down)) return;

    const listening = new AbortController();
    const { signal } = listening;
    const stop = () => {
      if (signal.aborted) return;
      listening.abort();
      document.body.classList.remove("busy");
      end?.();
    };
    // Frames must not swallow the pointer while something is being dragged.
    document.body.classList.add("busy");
    el.setPointerCapture(down.pointerId);
    el.addEventListener(
      "pointermove",
      (e) => {
        if (e.buttons === 0) return stop();
        move(e.clientX - down.clientX, e.clientY - down.clientY, e);
      },
      { signal },
    );
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
      el.addEventListener(type, stop, { signal });
  });
}
