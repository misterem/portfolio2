/** Phones, including phones turned sideways. Keep the same as the query in tokens.css. */
export const phoneQuery = matchMedia(
  "(max-width: 767.98px), (max-height: 499.98px) and (pointer: coarse)",
);
export const isPhone = () => phoneQuery.matches;

/** The visitor asked their device for less motion. */
export const calm = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;
