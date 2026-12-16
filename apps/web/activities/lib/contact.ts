import type { Provider } from "@bloom/core";
import { siteUrl } from "@/events/lib/site";

/** The ways to reach a provider, as links. There are no parent accounts yet, so contact happens off Bloom. */
export interface Contacts {
  whatsapp?: string;
  call?: { href: string; label: string };
  email?: string;
  website?: { href: string; label: string };
}

export function contactsFor(
  p: Pick<Provider, "name" | "phone" | "whatsapp" | "publicEmail" | "website">,
  activity?: { title: string; website?: string },
): Contacts {
  const about = activity ? `“${activity.title}”` : "your activities";
  const message = `Hello ${p.name}, I found ${about} on Bloom and would like to know more.`;
  const chat = p.whatsapp ?? p.phone;
  return {
    whatsapp: chat && `https://wa.me/${chat.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`,
    call: p.phone ? { href: `tel:${p.phone}`, label: p.phone } : undefined,
    email:
      p.publicEmail &&
      `mailto:${p.publicEmail}?subject=${encodeURIComponent(activity?.title ?? "Your activities on Bloom")}&body=${encodeURIComponent(message)}`,
    website: website(activity?.website ?? p.website),
  };
}

// Only web addresses: a stored "javascript:" link must never reach a page.
function website(raw: string | undefined): Contacts["website"] {
  try {
    const url = new URL(raw ?? "");
    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
    return { href: url.href, label: url.hostname.replace(/^www\./, "") };
  } catch {
    return undefined;
  }
}

/** "Report a concern": an email to Bloom about an activity or provider; undefined without an address. */
export function reportHref(about: string): string | undefined {
  const email = siteUrl.contactEmail();
  return email && `mailto:${email}?subject=${encodeURIComponent(`A concern about ${about}`)}`;
}
