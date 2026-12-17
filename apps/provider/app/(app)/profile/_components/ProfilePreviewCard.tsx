import { Avatar, Card, FormSectionLabel, Pill } from "@bloom/app-ui";
import s from "./profile.module.css";

// Figma "Public profile preview" side card (439:9221).
export function ProfilePreviewCard({
  name,
  badge,
  description,
  location,
  website,
}: {
  name: string;
  badge: string;
  description?: string;
  location?: string;
  website?: string;
}) {
  return (
    <Card variant="side" as="aside" aria-label="How parents will see you">
      <FormSectionLabel>HOW PARENTS WILL SEE YOU</FormSectionLabel>
      <div className={s.previewHead}>
        <Avatar name={name || "Your name"} size={56} />
        <div className={s.previewName}>
          <p className={s.previewTitle}>{name || "Your business name"}</p>
          <Pill tone="outline">{badge}</Pill>
        </div>
      </div>
      {description && <p className={s.previewBody}>{shorten(description, 110)}</p>}
      {location && <p className={s.previewMeta}>⌖&nbsp;&nbsp;{location}</p>}
      {website && (
        <p className={s.previewLink}>↗&nbsp;&nbsp;{website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</p>
      )}
    </Card>
  );
}

function shorten(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max).replace(/\s+\S*$/, "")}…`;
}
