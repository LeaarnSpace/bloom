// Coming-soon copy, as written in Figma (file xWvpSkQe0eZdZ27A78wtKc).
// Clean leads the words: every design shows clean's text (Figma 2576:53971),
// whatever its own frame says. Designs differ in look only.

import { routes } from "@bloom/design-kit";

export interface CategoryCopy {
  key: string;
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

export const interestCategories: CategoryCopy[] = [
  {
    key: "physical",
    title: "Physical & Athletic Development",
    examples: "Swimming, Gymnastics, Martial Arts, Team Sports",
  },
  { key: "creative", title: "Creative & Expressive Arts", examples: "Music, Dance, Drama & Theatre, Drawing" },
  { key: "cognitive", title: "Cognitive & Academic Enrichment", examples: "Tutoring, Languages, Chess & Board Games" },
  {
    key: "stem",
    title: "Science, Technology, Engineering & Math (STEM)",
    examples: "Coding, Robotics, Game Design, Building",
  },
  {
    key: "life-skills",
    title: "Life Skills & Practical Development",
    examples: "Cooking & Baking, Gardening, Financial Literacy",
  },
  {
    key: "social-emotional",
    title: "Social & Emotional Development",
    examples: "Emotional Regulation, Communication, Teamwork",
  },
  {
    key: "spiritual",
    title: "Spiritual & Soulical Development",
    examples: "Volunteering, Mindfulness, Values & Ethics",
  },
  {
    key: "socio-cultural",
    title: "Socio-Cultural Development",
    examples: "Community Engagement, Cultural Awareness, Global Citizenship",
  },
];

// The inclusive programmes, in clean's order. Keys are core CATEGORIES slugs, like the interests'.
export const specialNeedsCategories: CategoryCopy[] = [
  {
    key: "physical-medical",
    title: "Physical & Medical Needs",
    examples: "Cerebral palsy, muscular dystrophy, spina bifida, epilepsy, chronic asthma, juvenile arthritis",
  },
  {
    key: "sensory",
    title: "Sensory Needs",
    examples:
      "Visual impairment or blindness, hearing impairment or deafness, deaf-blindness, sensory processing disorders",
  },
  {
    key: "learning",
    title: "Learning & Intellectual Differences",
    examples: "Dyslexia, dyscalculia, dysgraphia, Down syndrome and other intellectual disabilities",
  },
  {
    key: "neurodevelopmental",
    title: "Neurodevelopmental & Mental Health",
    examples:
      "Autism spectrum disorder (ASD), ADHD, anxiety disorders, depression, oppositional defiant disorder (ODD)",
  },
];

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
      { label: "List your programme", to: "providerApp" },
      { label: "How it works" },
      { label: "Contact us", to: "contact" },
    ],
  },
];

export const footerTagline = ["Helping parents in Nigeria find", "the right opportunities for their children."];

export { copyrightNotice as copyright } from "@bloom/core";
