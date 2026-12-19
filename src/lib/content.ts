import { getCollection, getEntry, type CollectionEntry } from "astro:content";
import { sortProjects, toProject, type Project } from "./projects";

export type Profile = CollectionEntry<"profile">["data"];

export async function getProjects(): Promise<Project[]> {
  const entries = await getCollection("projects");
  return sortProjects(
    entries.map(({ id, data }) => ({
      id,
      data,
      name: data.name,
      order: data.order,
    })),
  ).map(({ id, data }) => toProject(id, data));
}

export async function getProfile(): Promise<Profile> {
  const entry = await getEntry("profile", "profile");
  if (!entry) throw new Error("src/content/profile.yaml is missing.");
  return entry.data;
}
