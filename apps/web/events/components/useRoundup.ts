"use client";

import { useActionState, useState } from "react";
import { subscribeToRoundup } from "@/events/actions";

export const ROUNDUP_CHANNELS = {
  email: {
    label: "Email",
    field: "EMAIL ADDRESS",
    type: "email",
    placeholder: "you@example.com",
    autoComplete: "email",
  },
  whatsapp: {
    label: "WhatsApp",
    field: "WHATSAPP NUMBER",
    type: "tel",
    placeholder: "0803 123 4567",
    autoComplete: "tel",
  },
} as const;
export type RoundupChannelId = keyof typeof ROUNDUP_CHANNELS;
export const ROUNDUP_CHANNEL_IDS = Object.keys(ROUNDUP_CHANNELS) as RoundupChannelId[];

// The weekly round-up sign-up, whatever it looks like: the server action, its
// result, and which channel (email or WhatsApp) is chosen.
export function useRoundup() {
  const [state, action, pending] = useActionState(subscribeToRoundup, {});
  const [channel, setChannel] = useState<RoundupChannelId>("email");
  return { state, action, pending, channel, setChannel, field: ROUNDUP_CHANNELS[channel] };
}
