import { Eyebrow, Lead, PageTitle, Pill } from "@bloom/app-ui";
import type { ReactNode } from "react";
import s from "./StepIntro.module.css";

// Eyebrow row ("STEP 2 OF 4" + saved/editing pill), title and lead at the top
// of each onboarding (439:9199) and add-listing (439:9828) form column.
export function StepIntro({
  eyebrow,
  saved,
  editing,
  title,
  lead,
}: {
  eyebrow: string;
  saved?: boolean;
  editing?: boolean | string;
  title: ReactNode;
  lead: ReactNode;
}) {
  return (
    <div className={s.intro}>
      <div className={s.eyebrowRow}>
        <Eyebrow>{eyebrow}</Eyebrow>
        {editing ? (
          <Pill tone="warning">{editing === true ? "Editing submitted details" : editing}</Pill>
        ) : (
          saved && <Pill tone="success">✓&nbsp;&nbsp;All changes saved</Pill>
        )}
      </div>
      <PageTitle>{title}</PageTitle>
      <Lead>{lead}</Lead>
    </div>
  );
}
