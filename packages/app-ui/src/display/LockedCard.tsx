import type { ReactNode } from "react";
import { Icon } from "../icons/Icon";
import { Card } from "./Card";
import { CardHeading } from "./Heading";
import { Pill } from "./Pill";
import s from "./Display.module.css";

// Figma "Locked" tiles on the Free dashboard (851:17240, 916:21): what a Pro
// block offers, with a lock tile and placeholder bars instead of data.
// With `locked={false}` the same block shows open: no lock, no placeholder,
// and `action` (a link to the feature, or a note) in place of the Pro pill.
export function LockedCard({
  eyebrow,
  title,
  children,
  bars = false,
  locked = true,
  action,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
  bars?: boolean;
  locked?: boolean;
  action?: ReactNode;
}) {
  return (
    <Card variant="panel" className={s.locked}>
      <div className={s.lockedTop}>
        <CardHeading eyebrow={eyebrow} title={title} as="h3" size="sm" />
        {locked && (
          <span className={s.lockTile}>
            <Icon name="lock" size={22} />
            <span className="visually-hidden">Locked</span>
          </span>
        )}
      </div>
      <p className={s.lockedBody}>{children}</p>
      {locked && bars && (
        <div className={s.lockedBars} aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      )}
      <div className={s.lockedFoot}>{locked ? <Pill tone="pro">Pro</Pill> : action}</div>
    </Card>
  );
}
