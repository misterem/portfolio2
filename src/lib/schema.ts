import { z, type ZodTypeAny } from "astro/zod";

const webAddress = z
  .string()
  .regex(/^https:\/\/\S+$/, "must be a full address starting with https://");
const link = z
  .string()
  .regex(
    /^(https:\/\/|\/)\S+$/,
    "must start with https://, or with / for a file in public",
  );
const text = z.string().trim().min(1, "can't be empty");

/** One file in src/content/projects. `image` is Astro's picture checker. */
export const projectSchema = <I extends ZodTypeAny>(image: () => I) =>
  z
    .object({
      name: text,
      type: z.enum(["website", "web app", "picture", "report"]),
      link,
      about: text,
      order: z.number().optional(),
      note: text.optional(),
      icon: image().optional(),
      button: text.optional(),
      picture: image().optional(),
      run: webAddress.optional(),
      pages: z.array(image()).min(1).optional(),
      source: webAddress.optional(),
      video: webAddress.optional(),
      folder: text.optional(),
      demo: z.enum(["random-walker", "emoji-model"]).optional(),
    })
    .strict()
    .superRefine((project, ctx) => {
      const need = (field: "picture" | "pages") =>
        ctx.addIssue({
          code: "custom",
          path: [field],
          message: `${field} is needed when type is "${project.type}"`,
        });
      const wantsPicture =
        project.type === "web app" || project.type === "picture";
      if (wantsPicture && !project.picture && !project.demo) need("picture");
      if (project.type === "report" && !project.pages) need("pages");
    });

/** src/content/profile.yaml */
export const profileSchema = <I extends ZodTypeAny>(image: () => I) =>
  z
    .object({
      name: text,
      headline: text,
      location: text,
      photo: image(),
      email: z.string().email(),
      links: z.array(z.object({ text, href: webAddress }).strict()),
      about: z.array(z.object({ label: text, value: text }).strict()),
      experience: z.array(
        z
          .object({
            title: text,
            place: text,
            dates: text,
            points: z.array(text),
          })
          .strict(),
      ),
      education: z.array(
        z.object({ place: text, points: z.array(text) }).strict(),
      ),
      skills: z.array(z.object({ label: text, value: text }).strict()),
      resume: z.object({ file: link, picture: image() }).strict(),
    })
    .strict();
