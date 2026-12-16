"use client";

import { useEffect, useState, type ReactNode } from "react";
import { shareLinks } from "@/events/lib/share";
import { CloseIcon } from "./icons";
import {
  CopiedRound,
  CopyRound,
  FacebookRound,
  GmailRound,
  MailRound,
  MessagesRound,
  ShareViaRound,
  TelegramRound,
  ThreadsRound,
  WhatsAppRound,
  XRound,
} from "./share-icons";
import s from "./share.module.css";
import { useSwipeDown } from "./useSwipeDown";

const COPY = { idle: "Copy Link", copied: "Link copied", failed: "Couldn’t copy" } as const;
const COPIED_MS = 2500;

// The apps, in order, after Copy Link and "Share via…". Only those a website
// can open with the link filled in; the rest (Instagram, Snapchat…) are in
// the device's own sheet. Text messages are for phones and tablets, Gmail's
// website for computers (phones have Mail, which opens the person's mail app).
const APPS = [
  { id: "whatsapp", label: "WhatsApp", icon: <WhatsAppRound /> },
  { id: "messages", label: "Messages", icon: <MessagesRound />, on: s.touchOnly },
  { id: "telegram", label: "Telegram", icon: <TelegramRound /> },
  { id: "facebook", label: "Facebook", icon: <FacebookRound /> },
  { id: "x", label: "X", icon: <XRound /> },
  { id: "threads", label: "Threads", icon: <ThreadsRound /> },
  { id: "gmail", label: "Gmail", icon: <GmailRound />, on: s.mouseOnly },
  { id: "email", label: "Mail", icon: <MailRound /> },
] satisfies { id: keyof ReturnType<typeof shareLinks>; label: string; icon: ReactNode; on?: string }[];

/**
 * What every share panel holds: what's being shared, any choices about it, and
 * the apps. Only drawn in the browser (while the panel is open).
 */
export function ShareSheet({
  title,
  lines,
  path,
  picture,
  pictureColour,
  close,
  children,
}: {
  title: string;
  /** Under the title, and written out in emails. */
  lines: string[];
  path: string;
  /** Fills a small square box. */
  picture: ReactNode;
  pictureColour?: string;
  close: () => void;
  /** Choices, between the top and the apps. */
  children?: ReactNode;
}) {
  const swipe = useSwipeDown(close);
  const url = new URL(path, window.location.origin).href;
  const links = shareLinks(title, lines, url);
  return (
    <>
      <div className={s.head} {...swipe}>
        {/* Phones: the grab bar, to tap or swipe down. Wider: a ✕. */}
        <button type="button" className={s.close} onClick={close} aria-label="Close">
          <CloseIcon width={16} height={16} />
        </button>
        <div className={s.picture} style={{ background: pictureColour }}>
          {picture}
        </div>
        <div className={s.about}>
          <p className={s.title}>{title}</p>
          {lines.map((line) => (
            <p key={line} className={s.details}>
              {line}
            </p>
          ))}
        </div>
      </div>
      {children}
      <ul className={s.apps}>
        <li>
          {/* Starts again when another link is chosen. */}
          <CopyLink key={url} url={url} />
        </li>
        {/* The device's own share sheet, where the browser has one. */}
        {typeof navigator.share === "function" && (
          <li>
            <button
              type="button"
              className={s.app}
              onClick={() => {
                // Rejects when the person closes the sheet: nothing to do.
                navigator.share({ title, url }).catch(() => undefined);
                close();
              }}
            >
              <ShareViaRound />
              Share via…
            </button>
          </li>
        )}
        {APPS.map(({ id, label, icon, on }) => (
          <li key={id} className={on}>
            <a
              href={links[id]}
              // A new tab for websites; messages and mail open their app from this one.
              {...(links[id].startsWith("https:") && { target: "_blank", rel: "noreferrer" })}
              className={s.app}
              onClick={close}
            >
              {icon}
              {label}
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}

function CopyLink({ url }: { url: string }) {
  const [state, setState] = useState<keyof typeof COPY>("idle");
  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), COPIED_MS);
    return () => clearTimeout(timer);
  }, [state]);
  return (
    <button
      type="button"
      className={s.app}
      onClick={async () => {
        try {
          // Missing on pages without https, where this throws too.
          await navigator.clipboard.writeText(url);
          setState("copied");
        } catch {
          setState("failed");
        }
      }}
    >
      {state === "copied" ? <CopiedRound /> : <CopyRound />}
      <span role="status">{COPY[state]}</span>
    </button>
  );
}
