import { SimilarSection as Similar } from "@/events/components/SimilarSection";
import type { CardOccurrence } from "@/events/lib/card-event";
import { EventCard } from "./EventCard";
import s from "./similar.module.css";
import t from "./tokens.module.css";

const CLASSES = {
  section: s.section,
  eyebrow: t.eyebrow,
  title: s.title,
  row: s.row,
  card: s.card,
  tile: s.tile,
  tileDay: s.tileDay,
  tileNumber: s.tileNumber,
  text: s.text,
  time: s.time,
  name: s.name,
  meta: s.meta,
  price: s.price,
};

// On phones the event page shows full event cards in place of the compact row.
const WITH_CARDS = { ...CLASSES, section: `${s.section} ${s.withCards}`, eyebrow: `${t.eyebrow} ${s.eyebrow}` };

// "Similar events" (event details) and "Still on this week" (event ended), in clean's look.
export function SimilarSection({
  phoneCards = false,
  ...props
}: {
  eyebrow: string;
  title: string;
  occurrences: CardOccurrence[];
  /** Full event cards on phones (event details, 1939:33216). */
  phoneCards?: boolean;
}) {
  return (
    <Similar {...props} classes={phoneCards ? WITH_CARDS : CLASSES} pastelTiles>
      {phoneCards && (
        <ul className={s.cards}>
          {props.occurrences.map((o) => (
            <li key={`${o.event.id}-${o.date}`}>
              <EventCard occurrence={o} phoneLayout="full" />
            </li>
          ))}
        </ul>
      )}
    </Similar>
  );
}
