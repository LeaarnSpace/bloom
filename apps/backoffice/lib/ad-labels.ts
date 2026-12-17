import { AD_SLOTS, AD_STATES, type AdImageWidth, type AdSlot, type AdState } from "@bloom/core";
import type { BadgeTone } from "@/ui";

export const AD_STATE_LOOK: Record<AdState, { tone: BadgeTone; label: string; tab: string }> = {
  live: { tone: "green", label: "Live", tab: "Live" },
  pending: { tone: "yellow", label: "Pending review", tab: "Pending" },
  scheduled: { tone: "blue", label: "Scheduled", tab: "Scheduled" },
  paused: { tone: "grey", label: "Paused", tab: "Paused" },
  ended: { tone: "grey", label: "Ended", tab: "Ended" },
  rejected: { tone: "red", label: "Rejected", tab: "Rejected" },
};

export const parseAdState = (value: unknown): AdState | undefined => AD_STATES.find((s) => s === value);

export const adSlotLabel = (slot: AdSlot) => AD_SLOTS.find((s) => s.id === slot)?.label ?? slot;

/** Where the back office shows an ad's picture (admins only): the full-width copy, or the smaller one for thumbnails. */
export const adImageSrc = (ad: { id: string; imageKey: string }, width: AdImageWidth = 1764) =>
  `/ads/${encodeURIComponent(ad.id)}/image?v=${encodeURIComponent(ad.imageKey)}${width === 1764 ? "" : `&w=${width}`}`;
