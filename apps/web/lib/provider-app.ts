// Where "List your programme" sends providers: the provider app. Set
// PROVIDER_APP_URL to move it (e.g. a preview deployment); unset, it's
// https://provider.bloom.ng. An invalid value falls back to that too.
const DEFAULT_PROVIDER_APP_URL = "https://provider.bloom.ng";

export function providerAppUrl(): string {
  const raw = process.env.PROVIDER_APP_URL?.trim();
  if (!raw) return DEFAULT_PROVIDER_APP_URL;
  try {
    const url = new URL(raw);
    if (url.protocol === "https:" || url.protocol === "http:") return url.href.replace(/\/$/, "");
  } catch {}
  console.warn(`PROVIDER_APP_URL "${raw}" isn't a web address; using ${DEFAULT_PROVIDER_APP_URL}.`);
  return DEFAULT_PROVIDER_APP_URL;
}
