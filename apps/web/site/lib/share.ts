// What a shared page says (an event, an activity): the dates, then the
// location, then the price; and the apps it can be shared to.

export interface ShareDetails {
  dates: string;
  place: string;
  price: string;
}

/** The details on one line: "12 Dec – 3 Jan · Lekki, Lagos · From ₦4,500". */
export const shareLine = ({ dates, place, price }: ShareDetails) => [dates, place, price].filter(Boolean).join(" · ");

/**
 * Each app's own "write a post" address, filled in. Chat and social apps get
 * only the link: their preview of it already says what it is, and WhatsApp hides
 * the long address when nothing else is in the message. Emails don't preview
 * links, so they get the title and `lines` in words.
 */
export function shareLinks(title: string, lines: string[], url: string) {
  const q = encodeURIComponent;
  const link = q(url);
  const email = q([title, ...lines, "", url].join("\n"));
  return {
    whatsapp: `https://wa.me/?text=${link}`,
    messages: `sms:?&body=${link}`,
    telegram: `https://t.me/share/url?url=${link}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${link}`,
    x: `https://x.com/intent/post?url=${link}`,
    threads: `https://www.threads.com/intent/post?url=${link}`,
    gmail: `https://mail.google.com/mail/?view=cm&fs=1&su=${q(title)}&body=${email}`,
    email: `mailto:?subject=${q(title)}&body=${email}`,
  };
}
