import { RoundupSignup } from "@/events/components/RoundupSignup";
import s from "@/site/designs/warm/landing.module.css";
import t from "@/site/designs/warm/tokens.module.css";

const CLASSES = {
  root: s.subscribe,
  eyebrow: s.subscribeEyebrow,
  intro: s.subscribeIntro,
  title: s.subscribeTitle,
  lead: s.subscribeLead,
  done: s.subscribeDone,
  form: s.subscribeForm,
  channels: s.channels,
  chip: t.chip,
  panels: s.subscribePanels,
  panel: s.subscribePanel,
  field: s.field,
  label: s.fieldLabel,
  input: s.fieldInput,
  error: s.fieldError,
  button: `${t.button} ${s.subscribeButton}`,
  channel: s.channel,
  channelIcon: s.channelIcon,
  channelName: s.channelName,
  channelNote: s.channelNote,
};

// "Subscribe card" in the hero (Figma 1884:39347), in warm's look. Phones
// show it after the results instead (2889:42568), so it's drawn in both places.
export function RoundupCard({ className }: { className?: string }) {
  return <RoundupSignup classes={{ ...CLASSES, root: `${CLASSES.root} ${className ?? ""}` }} />;
}
