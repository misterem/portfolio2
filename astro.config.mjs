// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import react from "@astrojs/react";
import netlify from "@astrojs/netlify";

import sitemap from "@astrojs/sitemap";

/**
 * The home page's styles are written in pixels, as they look on a laptop. This turns
 * them into rem, so everything grows with the text size set in tokens.css.
 */
const growWithScreen = {
  postcssPlugin: "grow-with-screen",
  /** @param {{ prop: string, value: string, parent?: any, source?: any }} decl */
  Declaration(decl) {
    const file = decl.source?.input.file ?? "";
    if (!/\/src\/styles\/(tokens|project-view|desktop|phone)\.css$/.test(file))
      return;
    if (decl.prop === "font-size" && decl.parent?.selector === "html") return;
    if (!decl.value.includes("px")) return;
    decl.value = decl.value.replace(
      /(\d*\.?\d+)px\b/g,
      (/** @type {string} */ _, /** @type {string} */ n) => `${+n / 16}rem`,
    );
  },
};

// https://astro.build/config
export default defineConfig({
  site: "https://maxaltman.com",

  vite: {
    plugins: [tailwindcss()],
    css: { postcss: { plugins: [growWithScreen] } },
  },

  integrations: [react(), sitemap()],
  adapter: netlify(),
  output: "server",
  // The toolbar would sit on top of the Dock.
  devToolbar: { enabled: false },
});
