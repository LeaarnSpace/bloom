// Coming-soon copy, as written in Figma (file xWvpSkQe0eZdZ27A78wtKc).
// Clean leads the words: every design shows clean's text (Figma 2576:53971),
// whatever its own frame says. Designs differ in look only.

import { categoryBySlug, type CategorySlug } from "@bloom/core";
import { routes } from "@bloom/design-kit";

export interface CategoryCopy {
  key: CategorySlug;
  /** Core's category name. */
  title: string;
  examples: string;
}

/** What a category card changes to on hover. Lines left out fade away. */
export interface CardHoverCopy {
  title?: string;
  examples?: string;
  explore?: string;
}

/** Until a category has activities, hovering its card says "Coming soon" (at the bottom, in place of "Explore"). */
export const comingSoonHover: CardHoverCopy = { explore: "Coming soon" };

// What each category card lists under its title.
const examples: Record<CategorySlug, string> = {
  physical: "Swimming, Gymnastics, Martial Arts, Team Sports",
  creative: "Music, Dance, Drama & Theatre, Drawing",
  cognitive: "Tutoring, Languages, Chess & Board Games",
  stem: "Coding, Robotics, Game Design, Building",
  "life-skills": "Cooking & Baking, Gardening, Financial Literacy",
  "social-emotional": "Emotional Regulation, Communication, Teamwork",
  spiritual: "Volunteering, Mindfulness, Values & Ethics",
  "socio-cultural": "Community Engagement, Cultural Awareness, Global Citizenship",
  "physical-medical": "Cerebral palsy, muscular dystrophy, spina bifida, epilepsy, chronic asthma, juvenile arthritis",
  sensory:
    "Visual impairment or blindness, hearing impairment or deafness, deaf-blindness, sensory processing disorders",
  learning: "Dyslexia, dyscalculia, dysgraphia, Down syndrome and other intellectual disabilities",
  neurodevelopmental:
    "Autism spectrum disorder (ASD), ADHD, anxiety disorders, depression, oppositional defiant disorder (ODD)",
};

const copy = (key: CategorySlug): CategoryCopy => ({ key, title: categoryBySlug(key)!.name, examples: examples[key] });

export const interestCategories: CategoryCopy[] = (
  [
    "physical",
    "creative",
    "cognitive",
    "stem",
    "life-skills",
    "social-emotional",
    "spiritual",
    "socio-cultural",
  ] as const
).map(copy);

// The inclusive programmes, in clean's order.
export const specialNeedsCategories: CategoryCopy[] = (
  ["physical-medical", "sensory", "learning", "neurodevelopmental"] as const
).map(copy);

/** A category card's link label. Hover turns it into "Coming soon" until the category has activities. */
export const exploreLabel = "Explore  →";

/** Hovering the card of a category that has activities. */
export const openHover: CardHoverCopy = { explore: exploreLabel };

/** Where an interest card goes: its activities, once it has some. */
export const categoryHref = (key: string, open: readonly string[] = []) =>
  open.includes(key) ? routes.activities(key) : undefined;

// The homepage's section text.
export const homeCopy = {
  interestTitle: "Find a programme by interest",
  inclusiveTitle: "Inclusive & Accessible Programmes",
  inclusiveIntro: "Programmes that welcome and support children with additional needs",
  loopIntro:
    "Swimming in Gbagada, coding in Lekki, piano in Ojodu. Discover activities close to home, see what matters before you decide, and hear from other parents who've been there.",
  loopPlaceholder: "Enter your Email",
  loopButton: "Stay in the loop",
};

// The hero headline: "Find what helps your child" then, set apart, "bloom".
export const heroHeadline = { lead: "Find what helps your child", emphasis: "bloom" };

// The header's link to the provider app (and the footer's PROVIDERS column).
export const listProgrammeLabel = "List your programme";

// Hero supporting copy, the same in every design.
export const heroLead =
  "Explore how children grow and learn. Choose an area to find programmes, providers, and available dates for your family.";

// "contact" and "providerApp" links get their address at render time
// (ComingSoonProps.contactEmail / providerAppUrl). The rest are plain text
// until their pages exist.
export interface FooterLink {
  label: string;
  to?: "contact" | "providerApp";
}

export const footerColumns: { heading: string; links: FooterLink[] }[] = [
  { heading: "TRUST", links: [{ label: "Privacy" }, { label: "Safeguarding" }, { label: "Disclaimer" }] },
  {
    heading: "PROVIDERS",
    links: [
      { label: listProgrammeLabel, to: "providerApp" },
      { label: "How it works" },
      { label: "Contact us", to: "contact" },
    ],
  },
];

export const footerTagline = ["Helping parents in Nigeria find", "the right opportunities for their children."];

export { copyrightNotice as copyright } from "@bloom/core";
