/** The footer's copyright line, with the current year (UTC). */
export function copyrightNotice(now = new Date()): string {
  return `© ${now.getUTCFullYear()} Learn Space Limited. Bloom is a Learnspace product.`;
}
