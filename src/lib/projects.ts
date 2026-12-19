import type { ImageMetadata } from "astro";

export type ProjectType = "website" | "web app" | "picture" | "report";
export type Demo = "random-walker" | "emoji-model";

/** What a project file holds. */
export interface ProjectData {
  name: string;
  type: ProjectType;
  link: string;
  about: string;
  order?: number;
  note?: string;
  icon?: ImageMetadata;
  button?: string;
  picture?: ImageMetadata;
  run?: string;
  pages?: ImageMetadata[];
  source?: string;
  video?: string;
  folder?: string;
  demo?: Demo;
}

/** A project with every default filled in. */
export interface Project {
  id: string;
  name: string;
  type: ProjectType;
  link: string;
  about: string;
  /** The sentence in the strip under the title bar. */
  note: string;
  /** Text of the blue button. */
  button: string;
  folder: string;
  /** Name in the menu bar while the window is in front. */
  appName: string;
  subtitle: string;
  /** The real thing is in the window from the start. */
  live: boolean;
  icon?: ImageMetadata;
  picture?: ImageMetadata;
  run?: string;
  pages: ImageMetadata[];
  source?: string;
  video?: string;
  demo?: Demo;
}

const RESERVED = ["about", "resume", "finder"];
const USUAL_FOLDERS = ["Websites", "Web apps", "Desktop apps", "Reports"];

const DEFAULTS: Record<
  ProjectType,
  Pick<Project, "button" | "note" | "folder" | "subtitle">
> = {
  website: {
    button: "Open full site",
    note: "This is the real website in a small window. Open the full site for the best experience.",
    folder: "Websites",
    subtitle: "",
  },
  "web app": {
    button: "Open full app",
    note: "This is a picture of the app. Run it here, or open the full app in a new tab.",
    folder: "Web apps",
    subtitle: "",
  },
  picture: {
    button: "Open full app",
    note: "This is a picture of the app, not the app itself.",
    folder: "Desktop apps",
    subtitle: "Preview of a desktop app",
  },
  report: {
    button: "Open full report",
    note: "This is the complete report.",
    folder: "Reports",
    subtitle: "Preview of a project",
  },
};

export function toProject(id: string, data: ProjectData): Project {
  if (RESERVED.includes(id))
    throw new Error(
      `A project file can't be called "${id}.yaml", because the desktop uses that name. Rename the file.`,
    );
  const defaults = { ...DEFAULTS[data.type] };
  if (data.type === "web app" && !data.run)
    defaults.note =
      "This is a picture of the app. Open the full app in a new tab.";

  const appNames: Record<ProjectType, string> = {
    website: "Safari",
    "web app": "Safari",
    picture: `${data.name} Preview`,
    report: "Preview",
  };
  const { order: _order, ...fields } = data;
  return {
    ...defaults,
    ...fields,
    id,
    pages: data.pages ?? [],
    appName: appNames[data.type],
    live: !data.demo && (data.type === "website" || data.type === "report"),
  };
}

/** Numbered projects first, then the rest by name. */
export function sortProjects<T extends { name: string; order?: number }>(
  list: T[],
): T[] {
  return [...list].sort(
    (a, b) =>
      (a.order ?? Infinity) - (b.order ?? Infinity) ||
      a.name.localeCompare(b.name),
  );
}

/** Finder's folders: only those with projects, the usual ones first. */
export function folders(projects: Project[]): string[] {
  const used = [...new Set(projects.map((p) => p.folder))];
  return [
    ...USUAL_FOLDERS.filter((f) => used.includes(f)),
    ...used.filter((f) => !USUAL_FOLDERS.includes(f)).sort(),
  ];
}
