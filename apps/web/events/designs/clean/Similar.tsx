import { SimilarSection as Similar } from "@/events/components/SimilarSection";
import type { CardOccurrence } from "@/events/lib/card-event";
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

// "Similar events" (event details) and "Still on this week" (event ended), in clean's look.
export function SimilarSection(props: { eyebrow: string; title: string; occurrences: CardOccurrence[] }) {
  return <Similar {...props} classes={CLASSES} pastelTiles />;
}
