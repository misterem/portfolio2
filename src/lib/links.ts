import email from "../assets/icons/email.svg?url";
import generic from "../assets/icons/generic.svg?url";
import github from "../assets/icons/github.svg?url";
import linkedin from "../assets/icons/linkedin.svg?url";

/** The icon for a contact link, chosen by its address. */
export function linkIcon(href: string): string {
  if (href.startsWith("mailto:")) return email;
  if (href.includes("linkedin.com")) return linkedin;
  if (href.includes("github.com")) return github;
  return generic;
}
