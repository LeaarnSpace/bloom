"use client";

import { useParams } from "next/navigation";
import type { ReactNode } from "react";

// For the few server files that get no route params (not-found pages): both
// designs' versions are drawn and the route's design segment picks one.
export function ByDesign({ clean, warm }: { clean: ReactNode; warm: ReactNode }) {
  return useParams<{ design?: string }>().design === "warm" ? warm : clean;
}
