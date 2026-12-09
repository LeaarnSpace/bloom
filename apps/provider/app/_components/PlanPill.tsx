import { Pill } from "@bloom/app-ui";
import { entitlementLabel, type Entitlement } from "@bloom/core";

// The provider's plan as the back office words it: "Free", "Pro · preview",
// "Pro · trial until 15 Dec". Pro tone on Pro, info otherwise.
export function PlanPill({ entitlement }: { entitlement: Entitlement }) {
  return <Pill tone={entitlement.plan === "pro" ? "pro" : "info"}>{entitlementLabel(entitlement)}</Pill>;
}
