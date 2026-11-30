import type { Metadata } from "next";
import { requireProvider } from "@/lib/session";
import { StepContent } from "../_components/StepContent";

export const metadata: Metadata = { title: "Add listing" };

// Step 1 before anything is saved; the first save creates the draft and
// moves to /listings/[id]/… (Figma 439:9797).
export default async function NewListingPage() {
  const { provider } = await requireProvider();
  return <StepContent step="basics" listing={null} provider={provider} />;
}
