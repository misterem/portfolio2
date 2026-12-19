import type { SiteConfig } from "../types";

// Page title, description and share picture.
// Projects and Max's own information are in src/content.
export const SITE_CONFIG: SiteConfig = {
  title: "Max Altman",
  author: "Max Moshe Altman",
  description:
    "Computer science student at The Hebrew University of Jerusalem with experience in IT and network" +
    " administration",
  lang: "en",
  siteLogo: "/max-1-small.jpg",
  navLinks: [
    { text: "Experience", href: "#experience" },
    { text: "Projects", href: "#projects" },
    { text: "About", href: "#about" },
  ],
  socialImage: "/zen-og.png",
  canonicalURL: "https://maxaltman.com",
};
