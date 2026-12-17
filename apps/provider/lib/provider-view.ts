import type { Provider } from "@bloom/core";
import type { ChecklistState, PillTone } from "@bloom/app-ui";

// How a provider's verification reads in the app. The data has one status
// (set by admins) plus whether CAC details were submitted.
export interface TrustBadge {
  label: string;
  tone: PillTone;
  // Short status for the dashboard card title (851:17225).
  headline: string;
}

export function hasCac(p: Provider): boolean {
  return !!p.cac?.registrationNumber && !!p.cac.businessType;
}

export function trustBadge(p: Provider): TrustBadge {
  if (p.status === "approved") return { label: "Identity verified", tone: "success", headline: "Identity verified" };
  if (p.status === "rejected")
    return { label: "Listed · verification declined", tone: "danger", headline: "Listed, verification declined" };
  if (hasCac(p) && p.verificationSubmittedAt)
    return {
      label: "Listed · verification in progress",
      tone: "warning",
      headline: "Listed, verification in progress",
    };
  return { label: "Listed", tone: "neutral", headline: "Listed, not yet verified" };
}

// The smaller white badge on "How parents will see you" (439:9228 / 439:9326).
export function sideBadgeLabel(p: Provider | null, stage: "details" | "credentials" | "preview"): string {
  if (!p) return "Listed";
  if (p.status === "approved") return "Identity verified";
  if (stage === "credentials" && !p.verificationSubmittedAt) return "Identity check pending";
  return hasCac(p) && p.verificationSubmittedAt
    ? stage === "credentials"
      ? "Identity check pending"
      : "Listed · verification in progress"
    : "Listed";
}

// "Area, City" on "How parents will see you". The provider's own category
// stays private: parents find them through their listings' categories.
export function locationLine(p: Pick<Provider, "area" | "city">): string {
  return [p.area, p.city].filter(Boolean).join(", ");
}

export interface ProfileCheck {
  key: string;
  icon: "user" | "image" | "award" | "building" | "shield";
  title: string;
  state: ChecklistState;
  status: string;
  href: string;
}

// Figma "Publish checklist" (439:9392).
export function profileChecklist(p: Provider): ProfileCheck[] {
  const detailsDone = !!(p.name && p.description && p.category && p.area && (p.phone || p.publicEmail));
  const quals = p.qualifications?.length ?? 0;
  const cac: ProfileCheck =
    p.status === "approved"
      ? {
          key: "cac",
          icon: "building",
          title: "CAC verification",
          state: "complete",
          status: "Verified",
          href: "/profile/credentials?edit=1#cac",
        }
      : p.status === "rejected"
        ? {
            key: "cac",
            icon: "building",
            title: "CAC verification",
            state: "missing",
            status: "Not approved — check the note and resubmit",
            href: "/profile/credentials?edit=1#cac",
          }
        : hasCac(p) && p.verificationSubmittedAt
          ? {
              key: "cac",
              icon: "building",
              title: "CAC verification",
              state: "review",
              status: "In review — about 2 working days",
              href: "/profile/credentials?edit=1#cac",
            }
          : {
              key: "cac",
              icon: "building",
              title: "CAC verification",
              state: "missing",
              status: "Missing — recommended, not required",
              href: "/profile/credentials?edit=1#cac",
            };
  return [
    {
      key: "details",
      icon: "user",
      title: "Profile details",
      state: detailsDone ? "complete" : "missing",
      status: detailsDone ? "Complete" : "Missing details",
      href: "/profile/details?edit=1",
    },
    {
      key: "logo",
      icon: "image",
      title: "Logo",
      state: p.logo ? "complete" : "missing",
      status: p.logo ? "Added" : "Missing — recommended, not required",
      href: "/profile/credentials?edit=1#logo",
    },
    {
      key: "quals",
      icon: "award",
      title: "Qualifications",
      state: quals ? "complete" : "missing",
      status: quals ? `${quals} uploaded` : "None yet — recommended, not required",
      href: "/profile/credentials?edit=1#qualifications",
    },
    cac,
    {
      key: "safety",
      icon: "shield",
      title: "Safety policy",
      state: p.safetyPolicy ? "complete" : "missing",
      status: p.safetyPolicy ? "Added" : "Missing — recommended, not required",
      href: "/profile/credentials?edit=1#safety",
    },
  ];
}

// "Experience: 5 years · 2 qualifications · Phone, WhatsApp and website shown"
export function experienceLine(p: Provider): string {
  const parts: string[] = [];
  if (p.yearsExperience !== undefined) parts.push(`Experience: ${yearsLabel(p.yearsExperience)}`);
  const q = p.qualifications?.length ?? 0;
  if (q) parts.push(`${q} qualification${q === 1 ? "" : "s"}`);
  const shown = [
    p.phone && "Phone",
    (p.whatsapp || p.phone) && "WhatsApp",
    p.website && "website",
    !p.phone && p.publicEmail && "email",
  ].filter(Boolean) as string[];
  if (shown.length) parts.push(`${joinWords(shown)} shown`);
  return parts.join("  ·  ");
}

export function yearsLabel(n: number): string {
  return n === 0 ? "Less than a year" : n >= 20 ? "20+ years" : `${n} year${n === 1 ? "" : "s"}`;
}

function joinWords(words: string[]): string {
  return words.length <= 1 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
}

export function displayPhone(e164?: string): string {
  if (!e164) return "";
  const m = /^\+234(\d{3})(\d{3})(\d{4})$/.exec(e164);
  return m ? `+234  ${m[1]} ${m[2]} ${m[3]}` : e164;
}
