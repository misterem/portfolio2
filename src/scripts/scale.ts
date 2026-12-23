const root = document.documentElement;

/** How much larger than on a laptop everything is drawn. tokens.css sets the size. */
export const scale = () => parseFloat(getComputedStyle(root).fontSize) / 16;

/**
 * Zooming in the browser shrinks the page's own width, which would shrink the content
 * again and cancel out. So the zoom is measured and handed to tokens.css.
 */
export function initScale() {
  let ratio = devicePixelRatio;
  let physicalWidth = innerWidth * ratio;
  let zoom = Number(root.style.getPropertyValue("--zoom")) || 1;
  const apply = () => root.style.setProperty("--scale", String(scale()));
  apply();

  window.addEventListener("resize", () => {
    const width = innerWidth * devicePixelRatio;
    // Same window, different pixels: a zoom. Otherwise it moved to another screen.
    if (
      devicePixelRatio !== ratio &&
      Math.abs(width / physicalWidth - 1) < 0.02
    ) {
      zoom *= devicePixelRatio / ratio;
      root.style.setProperty("--zoom", String(zoom));
      try {
        localStorage.setItem(
          "zoom",
          JSON.stringify({ zoom, ratio: devicePixelRatio }),
        );
      } catch {}
    }
    ratio = devicePixelRatio;
    physicalWidth = width;
    apply();
  });
}
