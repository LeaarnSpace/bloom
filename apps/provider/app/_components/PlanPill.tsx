import { Pill } from "@bloom/app-ui";
import { entitlementLabel, type Entitlement } from "@bloom/core";

// The provider's plan as Figma words it: "Free plan", "Pro plan", and while on
// a trial "Pro plan · trial until 15 Dec". Pro tone on Pro, info otherwise.
export function PlanPill({ entitlement }: { entitlement: Entitlement }) {
  const name = /\bplan$/i.test(entitlement.planName) ? entitlement.planName : `${entitlement.planName} plan`;
  const label = entitlement.source === "trial" ? entitlementLabel({ ...entitlement, planName: name }) : name;
  return <Pill tone={entitlement.plan === "pro" ? "pro" : "info"}>{label}</Pill>;
}
