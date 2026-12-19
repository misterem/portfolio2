type Stop = [offset: number, color: string];

const SKY: Record<"light" | "dark", Stop[]> = {
  light: [
    [0, "#2c5fb8"],
    [0.4, "#7f9ad8"],
    [0.7, "#f0b7a6"],
    [0.9, "#ffd9a0"],
  ],
  dark: [
    [0, "#070a20"],
    [0.5, "#1c1b4b"],
    [0.85, "#4d2f68"],
    [1, "#80455f"],
  ],
};
const GLOW: Record<"light" | "dark", [string, string]> = {
  light: ["rgba(255,246,214,.95)", "rgba(255,226,170,.5)"],
  dark: ["rgba(255,170,140,.28)", "rgba(255,150,150,.16)"],
};
const HILLS: Record<"light" | "dark", [string, string][]> = {
  light: [
    ["#eaa08f", "#c77f97"],
    ["#cf7d8b", "#9a5f93"],
    ["#9c5c8d", "#68468a"],
    ["#64458a", "#3c3475"],
    ["#3a3470", "#1b1d4e"],
  ],
  dark: [
    ["#6b3d66", "#3d2552"],
    ["#4b2c5c", "#2a1c47"],
    ["#33214f", "#1b143a"],
    ["#20183f", "#100d2a"],
    ["#14102e", "#07071a"],
  ],
};

/** Dusk hills, or the same hills at night. */
export function drawWallpaper(canvas: HTMLCanvasElement, dark: boolean) {
  const mode = dark ? "dark" : "light";
  const ratio = devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  const c = canvas.getContext("2d")!;
  c.scale(ratio, ratio);

  const gradient = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    stops: Stop[],
  ) => {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([at, color]) => g.addColorStop(at, color));
    return g;
  };

  c.fillStyle = gradient(0, 0, 0, h * 0.8, SKY[mode]);
  c.fillRect(0, 0, w, h);

  const glow = c.createRadialGradient(
    w * 0.62,
    h * 0.6,
    0,
    w * 0.62,
    h * 0.6,
    h * 0.6,
  );
  glow.addColorStop(0, GLOW[mode][0]);
  glow.addColorStop(0.25, GLOW[mode][1]);
  glow.addColorStop(1, "rgba(255,200,150,0)");
  c.fillStyle = glow;
  c.fillRect(0, 0, w, h);

  HILLS[mode].forEach(([top, bottom], i) => {
    const base = h * (0.58 + i * 0.088);
    const ridge = (x: number) =>
      base -
      Math.sin((x / w) * (3.6 + i * 0.9) + i * 2.1) * h * 0.065 -
      Math.sin((x / w) * (7.5 + i * 1.7) + i * 1.3) * h * 0.02;

    c.fillStyle = gradient(0, base - h * 0.08, w * 0.12, base + h * 0.24, [
      [0, top],
      [1, bottom],
    ]);
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= w + 4; x += 4) c.lineTo(x, ridge(x));
    c.lineTo(w, h);
    c.fill();

    c.strokeStyle = dark ? "rgba(255,190,190,.1)" : "rgba(255,236,210,.38)";
    c.lineWidth = 1.2;
    c.beginPath();
    for (let x = 0; x <= w + 4; x += 4) c.lineTo(x, ridge(x));
    c.stroke();
  });
}
