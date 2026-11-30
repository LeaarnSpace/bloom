import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "../icons/Icon";
import s from "./Display.module.css";

// Figma "Check" rows (preview checklists, 439:9345 / 439:10229): tinted icon
// tile, title, status line and an optional "Edit →" action.
export type ChecklistState = "complete" | "review" | "missing";

const TILE: Record<ChecklistState, string> = {
  complete: s.tile_complete!,
  review: s.tile_review!,
  missing: s.tile_missing!,
};

export function ChecklistRow({
  icon,
  state = "complete",
  title,
  status,
  href,
  action = "Edit",
}: {
  icon: IconName;
  state?: ChecklistState;
  title: ReactNode;
  status: ReactNode;
  href?: string;
  action?: string;
}) {
  return (
    <li className={s.check}>
      <span className={`${s.tile} ${TILE[state]}`}>
        <Icon name={icon} />
        {state !== "complete" && (
          <span className={s.tileBadge}>
            <Icon name={state === "review" ? "hourglass" : "plus"} size={9} strokeWidth={1.8} />
          </span>
        )}
      </span>
      <span className={s.checkText}>
        <span className={s.checkTitle}>{title}</span>
        <span className={s.checkStatus}>{status}</span>
      </span>
      {href && (
        <Link href={href} className={s.checkAction}>
          {action}
          <span className="visually-hidden"> {title}</span>
          <span aria-hidden="true">&nbsp;&nbsp;→</span>
        </Link>
      )}
    </li>
  );
}

export function Checklist({ children }: { children: ReactNode }) {
  return <ul className={s.checklist}>{children}</ul>;
}
