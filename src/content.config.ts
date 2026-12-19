import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { profileSchema, projectSchema } from "./lib/schema";

export const collections = {
  // Files starting with _ are examples and never appear on the site.
  projects: defineCollection({
    loader: glob({
      pattern: ["*.yaml", "!_*.yaml"],
      base: "./src/content/projects",
    }),
    schema: ({ image }) => projectSchema(image),
  }),
  profile: defineCollection({
    loader: glob({ pattern: "profile.yaml", base: "./src/content" }),
    schema: ({ image }) => profileSchema(image),
  }),
};
