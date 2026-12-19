import type { Demo } from "../../lib/projects";

export interface DemoModule {
  /** Builds the demo inside `stage` and returns a function that cleans it up. */
  mount(stage: HTMLElement): () => void;
}

const empty = async (): Promise<DemoModule> => ({ mount: () => () => {} });

/** Custom demos, loaded only when a project that uses them opens. */
export const demos: Record<Demo, () => Promise<DemoModule>> = {
  "random-walker": () => import("./random-walker"),
  "emoji-model": empty,
};
