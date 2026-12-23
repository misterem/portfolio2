import { track } from "../drag";
import { calm, isPhone } from "../layout";
import { scale } from "../scale";
import { loadPython, type Kind, type WalkerPython } from "./python/load";

interface Walk {
  color: string;
  /** x0, y0, x1, y1 for every step so far. */
  lines: number[];
  /** How much of `lines` is drawn. */
  shown: number;
}

const COLORS = ["#1fa34a", "#2f6bea", "#d97706", "#9333ea", "#e0341f"];
const INK = "#222";

const MARKUP = `
<div class="walk">
  <aside>
    <label data-at="name">Name
      <span class="row">
        <input type="text" value="Bob" maxlength="18" data-in="name" />
        <input type="color" value="#e0341f" aria-label="Walker color" data-in="color" />
      </span>
    </label>
    <label data-at="type">Type
      <select data-in="type">
        <option value="1">1. Any direction</option>
        <option value="2">2. Uneven steps</option>
        <option value="3">3. On a grid</option>
        <option value="4">4. Drawn to the center</option>
      </select>
    </label>
    <button class="pb" data-at="create" disabled>Create walker</button>
    <hr />
    <label data-at="walker">Walker<select data-in="walker"></select></label>
    <label data-at="steps"><span>Steps: <span data-out="steps">300</span></span>
      <input type="range" min="1" max="1000" value="300" data-in="steps" />
    </label>
    <button class="pb pri" data-at="go" disabled>Take steps</button>
    <hr />
    <button class="pb" data-at="wall" aria-pressed="false" disabled>Add wall</button>
    <button class="pb" data-at="stats" disabled>Show stats</button>
  </aside>
  <div class="plot">
    <canvas role="img" aria-label="The walks so far"></canvas>
    <div class="chart" hidden>
      <select aria-label="Graph">
        <option>Distance from center</option>
        <option>Distance from each axis</option>
        <option>Steps to exit radius</option>
        <option>Times crossed each axis</option>
      </select>
      <canvas></canvas>
    </div>
    <div class="msg" role="status">Starting Python…</div>
  </div>
</div>`;

export function mount(stage: HTMLElement): () => void {
  stage.innerHTML = MARKUP;
  const find = <T extends HTMLElement>(selector: string) =>
    stage.querySelector<T>(selector)!;
  const nameIn = find<HTMLInputElement>("[data-in=name]");
  const colorIn = find<HTMLInputElement>("[data-in=color]");
  const typeIn = find<HTMLSelectElement>("[data-in=type]");
  const walkerIn = find<HTMLSelectElement>("[data-in=walker]");
  const stepsIn = find<HTMLInputElement>("[data-in=steps]");
  const wallButton = find<HTMLButtonElement>("[data-at=wall]");
  const statsButton = find<HTMLButtonElement>("[data-at=stats]");
  const chart = find(".chart");
  const graphIn = find<HTMLSelectElement>(".chart select");
  const status = find("[role=status]");
  const plot = find(".plot");
  const canvas = find<HTMLCanvasElement>(".plot > canvas");
  const c = canvas.getContext("2d")!;

  const walks: Walk[] = [];
  const walls: number[][] = [];
  const view = { x: 0, y: 0, scale: isPhone() ? 0.75 : scale() };
  let python: WalkerPython | undefined;
  let placingWall = false;
  let draft: number[] | undefined;
  let animation = 0;
  let gone = false;

  const toScreenX = (x: number) =>
    canvas.clientWidth / 2 + view.x + x * view.scale;
  const toScreenY = (y: number) =>
    canvas.clientHeight / 2 + view.y + y * view.scale;
  function toDrawing(e: PointerEvent): [number, number] {
    const { left, top } = canvas.getBoundingClientRect();
    return [
      (e.clientX - left - canvas.clientWidth / 2 - view.x) / view.scale,
      (e.clientY - top - canvas.clientHeight / 2 - view.y) / view.scale,
    ];
  }

  function line(points: number[], from = 0) {
    c.moveTo(toScreenX(points[from]), toScreenY(points[from + 1]));
    c.lineTo(toScreenX(points[from + 2]), toScreenY(points[from + 3]));
  }

  function paint() {
    const s = scale();
    c.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    c.strokeStyle = INK;
    c.lineWidth = s;
    c.beginPath();
    const [x0, y0, up, right] = [
      toScreenX(0),
      toScreenY(0),
      toScreenY(-140),
      toScreenX(140),
    ];
    c.moveTo(x0, up);
    c.lineTo(x0, y0);
    c.lineTo(right, y0);
    c.moveTo(x0 - 3.5 * s, up + 8 * s);
    c.lineTo(x0, up);
    c.lineTo(x0 + 3.5 * s, up + 8 * s);
    c.moveTo(right - 8 * s, y0 - 3.5 * s);
    c.lineTo(right, y0);
    c.lineTo(right - 8 * s, y0 + 3.5 * s);
    c.stroke();

    c.lineWidth = 3 * s;
    for (const wall of draft ? [...walls, draft] : walls) {
      c.beginPath();
      line(wall);
      c.stroke();
    }

    c.lineWidth = 1.2 * s;
    c.lineJoin = "round";
    for (const walk of walks) {
      c.strokeStyle = walk.color;
      c.beginPath();
      for (let i = 0; i < walk.shown; i += 4) line(walk.lines, i);
      c.stroke();
    }
  }

  function fit(target: HTMLCanvasElement) {
    const ratio = devicePixelRatio || 1;
    target.width = target.clientWidth * ratio;
    target.height = target.clientHeight * ratio;
    target.getContext("2d")!.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function drawChart() {
    if (chart.hidden || !python || !walks.length) return;
    const target = chart.querySelector("canvas")!;
    fit(target);
    const g = target.getContext("2d")!;
    g.scale(scale(), scale());
    const w = target.clientWidth / scale();
    const h = target.clientHeight / scale();
    const series = python.stats(+walkerIn.value)[graphIn.selectedIndex];
    const most = series.flat().reduce((a, b) => Math.max(a, b), 1);
    const last = series[0].length - 1 || 1;
    const left = 44;
    const y = (share: number) => h - 18 - (h - 28) * share;

    g.font = "10px system-ui";
    g.fillStyle = "#555";
    g.strokeStyle = "#ddd";
    g.textAlign = "right";
    for (const share of [0, 0.5, 1]) {
      g.beginPath();
      g.moveTo(left, y(share));
      g.lineTo(w - 4, y(share));
      g.stroke();
      g.fillText(
        Math.round(most * share).toLocaleString("en-US"),
        left - 5,
        y(share) + 3,
      );
    }
    g.fillText(`${last.toLocaleString("en-US")} steps`, w - 4, h - 4);

    series.forEach((values, i) => {
      g.strokeStyle = g.fillStyle = ["#2f6bea", "#e0341f"][i];
      g.lineWidth = 1.4;
      g.beginPath();
      values.forEach((v, x) =>
        g.lineTo(left + ((w - left - 4) * x) / last, y(v / most)),
      );
      g.stroke();
      if (series.length > 1) {
        g.textAlign = "left";
        g.fillText(["X axis", "Y axis"][i], left + 6 + i * 44, 12);
      }
    });
  }

  function create() {
    const name = nameIn.value.trim() || `Walker ${walks.length + 1}`;
    const index = python!.create(name, +typeIn.value as Kind, colorIn.value);
    walks.push({ color: colorIn.value, lines: [], shown: 0 });
    walkerIn.add(new Option(name, String(index)));
    walkerIn.value = String(index);
    nameIn.value = `Walker ${walks.length + 1}`;
    colorIn.value = COLORS[(walks.length - 1) % COLORS.length];
    drawChart();
  }

  function takeSteps() {
    // Finish a walk that is still being drawn.
    cancelAnimationFrame(animation);
    for (const walk of walks) walk.shown = walk.lines.length;

    const walk = walks[+walkerIn.value];
    const from = walk.lines.length;
    walk.lines = walk.lines.concat(
      python!.steps(+walkerIn.value, +stepsIn.value),
    );
    const added = (walk.lines.length - from) / 4;
    const start = performance.now();
    const duration = calm() ? 0 : 1400;
    const draw = () => {
      const share = duration
        ? Math.min(1, (performance.now() - start) / duration)
        : 1;
      walk.shown = from + 4 * Math.floor(added * share);
      paint();
      if (share < 1) animation = requestAnimationFrame(draw);
      else drawChart();
    };
    draw();
  }

  function setPlacing(on: boolean) {
    placingWall = on;
    draft = undefined;
    wallButton.classList.toggle("act", on);
    wallButton.setAttribute("aria-pressed", String(on));
    canvas.style.cursor = on ? "crosshair" : "grab";
  }

  find("[data-at=create]").addEventListener("click", create);
  find("[data-at=go]").addEventListener("click", takeSteps);
  wallButton.addEventListener("click", () => setPlacing(!placingWall));
  statsButton.addEventListener("click", () => {
    chart.hidden = !chart.hidden;
    statsButton.textContent = chart.hidden ? "Show stats" : "Hide stats";
    drawChart();
  });
  stepsIn.addEventListener("input", () => {
    find("[data-out=steps]").textContent = stepsIn.value;
  });
  graphIn.addEventListener("change", drawChart);
  walkerIn.addEventListener("change", drawChart);

  const zoomTo = (scale: number) =>
    (view.scale = Math.max(0.1, Math.min(6, scale)));

  // Two fingers zoom around the point between them. One finger pans, below.
  const fingers = new Map<number, PointerEvent>();
  let pinch: { spread: number; scale: number; at: number[] } | undefined;
  let pinched = false;

  /** Distance between the two fingers, and the point halfway, from the center. */
  function measure() {
    const [a, b] = [...fingers.values()];
    const { left, top, width, height } = canvas.getBoundingClientRect();
    return {
      spread: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1,
      x: (a.clientX + b.clientX) / 2 - left - width / 2,
      y: (a.clientY + b.clientY) / 2 - top - height / 2,
    };
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch" || !python) return;
    if (e.isPrimary) fingers.clear();
    fingers.set(e.pointerId, e);
    if (fingers.size !== 2) return;
    const { spread, x, y } = measure();
    const at = [(x - view.x) / view.scale, (y - view.y) / view.scale];
    pinch = { spread, scale: view.scale, at };
    pinched = true;
    draft = undefined;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, e);
    if (!pinch) return;
    const { spread, x, y } = measure();
    zoomTo((pinch.scale * spread) / pinch.spread);
    view.x = x - pinch.at[0] * view.scale;
    view.y = y - pinch.at[1] * view.scale;
    paint();
  });
  for (const type of ["pointerup", "pointercancel"] as const)
    canvas.addEventListener(type, (e) => {
      fingers.delete(e.pointerId);
      pinch = undefined;
    });

  let origin = { x: 0, y: 0 };
  setPlacing(false);
  track(canvas, {
    start(e) {
      if (!python) return false;
      pinched = false;
      if (placingWall) draft = [...toDrawing(e), ...toDrawing(e)];
      else {
        origin = { x: view.x, y: view.y };
        canvas.style.cursor = "grabbing";
      }
      return true;
    },
    move(dx, dy, e) {
      // After a pinch, the finger that is left must not make the drawing jump.
      if (pinched) return;
      if (draft) draft.splice(2, 2, ...toDrawing(e));
      else {
        view.x = origin.x + dx;
        view.y = origin.y + dy;
      }
      paint();
    },
    end() {
      if (draft) {
        const [x0, y0, x1, y1] = draft;
        if (Math.hypot(x1 - x0, y1 - y0) > 4) {
          python!.wall(x0, y0, x1, y1);
          walls.push(draft);
        }
        setPlacing(false);
        paint();
      } else canvas.style.cursor = placingWall ? "crosshair" : "grab";
    },
  });
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      zoomTo(view.scale * Math.exp(-e.deltaY * 0.002));
      paint();
    },
    { passive: false },
  );

  const resize = new ResizeObserver(() => {
    fit(canvas);
    paint();
    drawChart();
  });
  resize.observe(plot);

  loadPython().then(
    (py) => {
      if (gone) return;
      python = py;
      python.reset();
      status.textContent = "";
      for (const button of stage.querySelectorAll<HTMLButtonElement>(
        "aside button",
      ))
        button.disabled = false;
      create();
      takeSteps();
    },
    () => {
      status.textContent =
        "Python could not load. Check your connection, then open this window again.";
    },
  );

  return () => {
    gone = true;
    cancelAnimationFrame(animation);
    resize.disconnect();
  };
}
