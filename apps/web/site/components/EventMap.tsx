import s from "./EventMap.module.css";

// A map of the event's address, from Google Maps' standard embed (no account
// or key needed). Both designs show it in the same place; it loads only when
// scrolled near, and the address search happens on Google's side.
export function EventMap({ address, className }: { address: string; className?: string }) {
  return (
    <iframe
      src={`https://maps.google.com/maps?q=${encodeURIComponent(address)}&z=15&output=embed`}
      title={`Map of ${address}`}
      className={[s.map, className].filter(Boolean).join(" ")}
      loading="lazy"
      referrerPolicy="no-referrer-when-downgrade"
      allowFullScreen
    />
  );
}
