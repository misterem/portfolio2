import statsSource from "./Stats.py?raw";
import walkerSource from "./Walker.py?raw";
import bridgeSource from "./bridge.py?raw";

const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.29.0/full/";

interface Pyodide {
  FS: { writeFile(path: string, text: string): void };
  runPython(code: string): unknown;
  globals: { get(name: string): (...args: unknown[]) => unknown };
}
declare global {
  interface Window {
    loadPyodide?(options: { indexURL: string }): Promise<Pyodide>;
  }
}

export type Kind = 1 | 2 | 3 | 4;

/** The original Random Walker code, ready to call. */
export interface WalkerPython {
  reset(): void;
  create(name: string, kind: Kind, color: string): number;
  /** Takes steps and returns the lines walked, as x0, y0, x1, y1 over and over. */
  steps(index: number, count: number): number[];
  wall(x0: number, y0: number, x1: number, y1: number): void;
  /** The series of each of the four graphs. */
  stats(index: number): number[][][];
}

let loading: Promise<WalkerPython> | undefined;

function addScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error(`Could not load ${src}`));
    };
    document.head.append(script);
  });
}

async function load(): Promise<WalkerPython> {
  if (!window.loadPyodide) await addScript(`${PYODIDE}pyodide.js`);
  const py = await window.loadPyodide!({ indexURL: PYODIDE });
  py.FS.writeFile("Walker.py", walkerSource);
  py.FS.writeFile("Stats.py", statsSource);
  py.runPython(bridgeSource);
  const call = (name: string, ...args: unknown[]) =>
    py.globals.get(name)(...args);
  return {
    reset: () => void call("reset"),
    // Type 4 needs the odds of each direction, then of heading to the center.
    create: (name, kind, color) =>
      call(
        "create",
        name,
        kind,
        color,
        kind === 4 ? "[0.15,0.15,0.15,0.15,0.4]" : "[]",
      ) as number,
    steps: (index, count) => JSON.parse(call("steps", index, count) as string),
    wall: (...points) => void call("wall", ...points),
    stats: (index) => JSON.parse(call("stats", index) as string),
  };
}

/** Loads Python once. A failed load is forgotten, so the next try starts over. */
export function loadPython(): Promise<WalkerPython> {
  loading ??= load().catch((error) => {
    loading = undefined;
    throw error;
  });
  return loading;
}
