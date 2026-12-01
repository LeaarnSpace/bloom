"use client";

import { useActionState, useState } from "react";
import type { SignupList } from "@bloom/core";
import { joinList } from "@/events/actions";

// The WhatsApp channel people join for the round-up (no numbers are collected).
// Missing: the WhatsApp option isn't offered.
export const WHATSAPP_CHANNEL_URL = process.env.NEXT_PUBLIC_WHATSAPP_CHANNEL_URL || undefined;

export const ROUNDUP_CHANNELS = { email: "Email", whatsapp: "WhatsApp" } as const;
export type RoundupChannelId = keyof typeof ROUNDUP_CHANNELS;
export const ROUNDUP_CHANNEL_IDS = (Object.keys(ROUNDUP_CHANNELS) as RoundupChannelId[]).filter(
  (id) => id !== "whatsapp" || WHATSAPP_CHANNEL_URL,
);

export const SIGNUP_THANKS: Record<SignupList, string> = {
  roundup: "Thanks, we’ve got your email. The round-up arrives every Friday.",
  loop: "Thanks, we’ve got your email. We’ll keep you in the loop.",
};

// An email sign-up form ("roundup" or "loop"): the server action, its result,
// and, for the round-up, which channel is chosen (email, or a link to the
// WhatsApp channel).
export function useSignup(list: SignupList) {
  const [join] = useState(() => joinList.bind(null, list));
  const [state, action, pending] = useActionState(join, {});
  const [channel, setChannel] = useState<RoundupChannelId>("email");
  return { state, action, pending, channel, setChannel, thanks: SIGNUP_THANKS[list] };
}
