import { ENDED_COPY } from "../lib/detail";
import { siteUrl } from "@/site/lib/site";

// "Think this is a mistake? Contact us and we will check." on the ended page,
// in both designs; "Contact us" links to the contact page when there is one.
export function EndedNote({ className, linkClassName }: { className?: string; linkClassName?: string }) {
  const [before, link, after] = ENDED_COPY.mistake;
  const contact = siteUrl.contact();
  return (
    <p className={className}>
      {before}{" "}
      {contact ? (
        <a href={contact} className={linkClassName}>
          {link}
        </a>
      ) : (
        link
      )}{" "}
      {after}
    </p>
  );
}
