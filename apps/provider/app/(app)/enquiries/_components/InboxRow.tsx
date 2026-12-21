import type { ReactNode } from "react";
import s from "./enquiries.module.css";

// One row of the Chats (439:9493) and Leads (852:16871, 852:17196) inboxes.
// Desktop: picture, then name · tag · "about …" over the summary, then the
// time, status and action on the right. Phones (3316:55365, 3316:55432): name
// over "about …" with the time beside them, then the tag and status, the
// summary, and the action under it on the right.
export function InboxRow({
  picture,
  name,
  tag,
  about,
  summary,
  stamp,
  status,
  action,
}: {
  picture: ReactNode;
  name: ReactNode;
  tag?: ReactNode;
  about: ReactNode;
  summary: ReactNode;
  stamp: ReactNode;
  status?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <li className={s.row}>
      <span className={s.rowPicture}>{picture}</span>
      <div className={s.rowText}>
        <div className={s.rowTop}>
          {name}
          {tag && <span className={s.rowTag}>{tag}</span>}
          <span className={s.rowAbout}>{about}</span>
        </div>
        <span className={s.rowSummary}>{summary}</span>
      </div>
      <div className={s.rowEnd}>
        <span className={s.stamp}>{stamp}</span>
        {status && <span className={s.rowTag}>{status}</span>}
        {action && <span className={s.rowAction}>{action}</span>}
      </div>
    </li>
  );
}
