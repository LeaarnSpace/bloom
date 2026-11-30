import { LISTING_STEPS, type ListingStep } from "@bloom/core";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireListing } from "@/lib/session";
import { StepContent } from "../../_components/StepContent";

type Params = Promise<{ id: string; step: string }>;

function isStep(step: string): step is ListingStep {
  return (LISTING_STEPS as readonly string[]).includes(step);
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { step } = await params;
  const titles: Record<ListingStep, string> = {
    basics: "Activity basics",
    audience: "Audience and format",
    schedule: "Schedule",
    price: "Price and inclusions",
  };
  return { title: isStep(step) ? titles[step] : "Listing" };
}

// Steps 1–4 of an existing listing (439:9797, 439:9867, 439:9952/439:10038, 439:10112).
export default async function ListingStepPage({ params }: { params: Params }) {
  const { id, step } = await params;
  if (!isStep(step)) notFound();
  const { provider, listing } = await requireListing(id);
  return <StepContent step={step} listing={listing} provider={provider} />;
}
