import type { Enquiry, Lead, Listing, Provider, StoredFile, TrackedEvent } from "@bloom/core";

// Demo data: children's programmes in Nigerian cities. Ids p1–p3 and l1–l7 are
// stable (other code and tests refer to them). Bluewave (p1) mirrors the Figma
// provider screens and is still "pending" verification, so onboarding and
// verification states can be seen. Activity (enquiries, leads, events) is
// placed relative to when the process starts, so inboxes and stats look current.

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const startedAt = Date.now();
const ago = (ms: number) => new Date(startedAt - ms).toISOString();

function file(key: string, name: string, contentType = "application/pdf", size = 180_000): StoredFile {
  return { key, name, contentType, size, uploadedAt: "2026-11-02T10:00:00Z" };
}

// References only: the memory file store holds no bytes for these.
export const seedFiles: StoredFile[] = [
  file("seed-lifeguard-cert", "lifeguard-cert.pdf"),
  file("seed-safeguarding", "safeguarding.pdf"),
  file("seed-bluewave-logo", "bluewave-logo.png", "image/png", 42_000),
  file("seed-bluewave-cac", "cac-certificate.pdf"),
  file("seed-bluewave-policy", "Safety and pick-up policy.pdf"),
  file("seed-december-prices", "December camp price list.pdf"),
];
const [lifeguardCert, safeguarding, bluewaveLogo, bluewaveCac, , decemberPrices] = seedFiles;

export const seedProviders: Provider[] = [
  {
    id: "p1",
    slug: "bluewave-swim-school",
    name: "Bluewave Swim School",
    description:
      "A small swim school teaching children aged 5 to 15 in groups of six or fewer. Coaches are certified lifeguards.",
    category: "Physical & Athletic Development",
    city: "Lagos",
    area: "Gbagada",
    phone: "+2348012345678",
    publicEmail: "hello@bluewave.example",
    website: "https://bluewaveswim.ng",
    timeZone: "Africa/Lagos",
    yearsExperience: 5,
    experienceSummary: "Head coach at a Lagos swim club for 5 years; founded Bluewave in 2021.",
    qualifications: [
      { id: "q1", title: "Lifeguard certification", file: lifeguardCert! },
      { id: "q2", title: "Child safeguarding course", file: safeguarding! },
    ],
    logo: bluewaveLogo,
    cac: { registrationNumber: "RC 1234567", businessType: "Limited company", certificate: bluewaveCac },
    status: "pending",
    createdAt: "2026-11-01T09:00:00Z",
    verificationSubmittedAt: "2026-11-02T10:00:00Z",
    publishedAt: "2026-11-02T10:05:00Z",
  },
  {
    id: "p2",
    slug: "little-einsteins-coding-club",
    name: "Little Einsteins Coding Club",
    description: "After-school and holiday coding for children: Scratch, Python and robotics in small groups.",
    category: "Science, Technology, Engineering & Math (STEM)",
    city: "Abuja",
    area: "Wuse 2",
    phone: "+2348031234567",
    publicEmail: "hello@littleeinsteins.example",
    timeZone: "Africa/Lagos",
    yearsExperience: 8,
    cac: { registrationNumber: "BN 2345678", businessType: "Business name" },
    status: "approved",
    createdAt: "2026-11-01T09:00:00Z",
    verificationSubmittedAt: "2026-11-01T12:00:00Z",
    publishedAt: "2026-11-01T12:05:00Z",
  },
  {
    id: "p3",
    slug: "rhythm-and-keys-music-studio",
    name: "Rhythm & Keys Music Studio",
    description:
      "Piano, violin and choir for children aged 5 and up, taught by graduates of the Musical Society of Nigeria.",
    category: "Creative & Expressive Arts",
    city: "Port Harcourt",
    area: "GRA",
    timeZone: "Africa/Lagos",
    yearsExperience: 12,
    status: "approved",
    createdAt: "2026-11-01T09:00:00Z",
    verificationSubmittedAt: "2026-11-01T15:00:00Z",
    publishedAt: "2026-11-01T15:05:00Z",
  },
];

// Accounts linked to the seed providers. Sign in with these and the code
// printed in the server log.
export const seedUsers = [
  { email: "hello@bluewaveswim.ng", providerId: "p1" },
  { phone: "+2348031234567", providerId: "p2" },
  { email: "studio@rhythmandkeys.example", providerId: "p3" },
  // Demo login for trying the provider portal: Bluewave Swim School, approved, with listings.
  { email: "demo@bloom.example", providerId: "p1" },
];

const lagos = { lat: 6.5244, lng: 3.3792 };
const gbagada = { lat: 6.5536, lng: 3.3915 };

export const seedListings: Listing[] = [
  {
    id: "l1",
    providerId: "p1",
    title: "December Swim Camp",
    description:
      "Five mornings of supervised swimming for children who are comfortable in the water. Coaches work in small groups to build stroke technique, breathing and water-safety habits.",
    category: "Physical & Athletic Development",
    tags: ["Swimming", "Water safety"],
    websiteUrl: "https://bluewaveswim.ng/december-camp",
    city: "Lagos",
    area: "Gbagada",
    address: "14 Pool Lane, Gbagada Phase 2, Lagos",
    location: gbagada,
    ageBands: ["7-9"],
    groupSize: "Up to 6 per coach",
    format: "venue",
    season: "School holidays (December)",
    schedule: {
      kind: "recurring",
      days: ["mon", "tue", "wed", "thu", "fri"],
      startTime: "09:00",
      endTime: "11:00",
      frequency: "weekly",
      firstSession: "2026-12-14",
      lastSession: "2026-12-18",
    },
    price: { amount: 45_000, currency: "NGN" },
    priceBasis: "programme",
    inclusions: ["Pool fees and coaching", "Swim cap", "Certificate"],
    extraCosts: [{ label: "Swimwear and towel — bring your own", amount: { amount: 0, currency: "NGN" } }],
    priceList: decemberPrices,
    rating: { average: 4.8, count: 24 },
    status: "approved",
    createdAt: "2026-10-28T09:00:00Z",
    updatedAt: "2026-10-28T09:00:00Z",
  },
  {
    id: "l2",
    providerId: "p1",
    title: "Saturday Swim Club",
    description: "A weekly club for children learning to swim, from first floats to confident lengths.",
    category: "Physical & Athletic Development",
    tags: ["Swimming", "Beginners"],
    city: "Lagos",
    area: "Gbagada",
    address: "14 Pool Lane, Gbagada Phase 2, Lagos",
    location: gbagada,
    ageBands: ["5-6", "7-9"],
    groupSize: "Up to 6 per coach",
    format: "venue",
    season: "All year",
    schedule: {
      kind: "recurring",
      days: ["sat"],
      startTime: "09:00",
      endTime: "10:00",
      frequency: "weekly",
      firstSession: "2026-09-05",
    },
    price: { amount: 20_000, currency: "NGN" },
    priceBasis: "month",
    inclusions: ["Pool fees and coaching"],
    rating: { average: 4.7, count: 9 },
    status: "approved",
    createdAt: "2026-11-02T12:30:00Z",
    updatedAt: "2026-11-02T12:30:00Z",
  },
  {
    id: "l3",
    providerId: "p2",
    title: "Junior Coders: Scratch and Python",
    description: "Children build games and animations in Scratch, then move on to their first Python programs.",
    category: "Science, Technology, Engineering & Math (STEM)",
    tags: ["Coding", "Scratch", "Python"],
    city: "Abuja",
    area: "Wuse 2",
    address: "Plot 22, Aminu Kano Crescent, Wuse 2, Abuja",
    location: { lat: 9.0765, lng: 7.4826 },
    ageBands: ["10-12", "13-15"],
    groupSize: "Up to 10 per coach",
    format: "venue",
    season: "School term",
    schedule: {
      kind: "recurring",
      days: ["tue", "thu"],
      startTime: "16:00",
      endTime: "17:30",
      frequency: "weekly",
      firstSession: "2026-09-15",
      lastSession: "2026-12-10",
    },
    price: { amount: 60_000, currency: "NGN" },
    priceBasis: "term",
    inclusions: ["Laptop use", "Project certificate"],
    rating: { average: 4.9, count: 31 },
    status: "approved",
    createdAt: "2026-11-05T08:15:00Z",
    updatedAt: "2026-11-05T08:15:00Z",
  },
  {
    id: "l4",
    providerId: "p2",
    title: "Robotics Holiday Bootcamp",
    description: "A one-day bootcamp where children build and program a small robot to take home.",
    category: "Science, Technology, Engineering & Math (STEM)",
    tags: ["Robotics"],
    city: "Abuja",
    area: "Garki",
    address: "Area 11 Community Hall, Garki, Abuja",
    location: { lat: 9.0347, lng: 7.4892 },
    ageBands: ["10-12"],
    groupSize: "Up to 10 per coach",
    format: "venue",
    season: "School holidays (December)",
    schedule: { kind: "one_off", date: "2026-12-19", startTime: "10:00", durationMinutes: 300 },
    price: { amount: 35_000, currency: "NGN" },
    priceBasis: "programme",
    inclusions: ["Robot kit", "Lunch"],
    status: "approved",
    createdAt: "2026-10-20T15:45:00Z",
    updatedAt: "2026-10-20T15:45:00Z",
  },
  {
    id: "l5",
    providerId: "p3",
    title: "Piano for Beginners",
    description: "One-to-one piano lessons covering reading music, rhythm and a first recital piece.",
    category: "Creative & Expressive Arts",
    tags: ["Piano", "Music"],
    city: "Port Harcourt",
    area: "GRA",
    address: "5 Tombia Street, GRA Phase 2, Port Harcourt",
    location: { lat: 4.8156, lng: 7.0498 },
    ageBands: ["5-6", "7-9", "10-12"],
    groupSize: "One to one",
    format: "venue",
    season: "All year",
    schedule: {
      kind: "recurring",
      days: ["wed"],
      startTime: "15:00",
      endTime: "15:45",
      frequency: "weekly",
      firstSession: "2026-09-02",
    },
    price: { amount: 8_000, currency: "NGN" },
    priceBasis: "session",
    status: "approved",
    createdAt: "2026-11-08T10:00:00Z",
    updatedAt: "2026-11-08T10:00:00Z",
  },
  {
    id: "l6",
    providerId: "p1",
    title: "August Swim Camp",
    description: "A week of swimming for confident older swimmers, with stroke refinement and a mini gala on Friday.",
    category: "Physical & Athletic Development",
    tags: ["Swimming"],
    city: "Lagos",
    area: "Gbagada",
    address: "14 Pool Lane, Gbagada Phase 2, Lagos",
    location: gbagada,
    ageBands: ["10-12", "13-15"],
    format: "venue",
    season: "School holidays (August)",
    schedule: {
      kind: "recurring",
      days: ["mon", "tue", "wed", "thu", "fri"],
      startTime: "09:00",
      endTime: "11:00",
      frequency: "weekly",
      firstSession: "2027-08-02",
      lastSession: "2027-08-06",
    },
    price: { amount: 45_000, currency: "NGN" },
    priceBasis: "programme",
    status: "draft",
    createdAt: "2026-11-09T14:20:00Z",
    updatedAt: "2026-11-09T14:20:00Z",
  },
  {
    id: "l7",
    providerId: "p2",
    title: "Weekend Coding for Teens",
    description: "Saturday web development for teenagers: HTML, CSS and a first JavaScript project.",
    category: "Science, Technology, Engineering & Math (STEM)",
    tags: ["Coding", "Web"],
    city: "Abuja",
    area: "Wuse 2",
    location: { lat: 9.0866, lng: 7.4931 },
    ageBands: ["13-15"],
    format: "online",
    season: "All year",
    schedule: {
      kind: "recurring",
      days: ["sat"],
      startTime: "11:00",
      endTime: "13:00",
      frequency: "weekly",
      firstSession: "2026-12-05",
    },
    price: { amount: 25_000, currency: "NGN" },
    priceBasis: "month",
    status: "pending",
    createdAt: "2026-11-10T07:00:00Z",
    updatedAt: "2026-11-10T07:00:00Z",
  },
  {
    id: "l8",
    providerId: "p1",
    title: "Parent and Toddler Splash",
    description: "Water confidence for toddlers, in the pool with a parent.",
    category: "Physical & Athletic Development",
    tags: ["Swimming", "Toddlers"],
    city: "Lagos",
    area: "Gbagada",
    address: "14 Pool Lane, Gbagada Phase 2, Lagos",
    location: lagos,
    ageBands: ["5-6"],
    format: "venue",
    season: "All year",
    schedule: { kind: "one_off", date: "2026-12-12", startTime: "10:00", durationMinutes: 60 },
    price: { amount: 5_000, currency: "NGN" },
    priceBasis: "session",
    status: "rejected",
    reviewNote:
      "Bloom lists programmes for ages 5 and up. Please confirm the youngest age you take, or remove this listing.",
    createdAt: "2026-11-11T09:00:00Z",
    updatedAt: "2026-11-11T09:00:00Z",
  },
];

let messageId = 0;
const message = (
  from: "parent" | "provider",
  body: string,
  at: string,
  extra: Partial<Enquiry["messages"][number]> = {},
) => ({
  id: `m${++messageId}`,
  from,
  kind: "message" as const,
  body,
  at,
  ...extra,
});

function enquiry(e: Omit<Enquiry, "createdAt" | "updatedAt">): Enquiry {
  return { ...e, createdAt: e.messages[0]!.at, updatedAt: e.messages.at(-1)!.at };
}

export const seedEnquiries: Enquiry[] = [
  enquiry({
    id: "e1",
    providerId: "p1",
    listingId: "l1",
    parent: { name: "Adaeze O.", childAgeBand: "7-9", childAge: 8, phoneVerified: true, area: "Gbagada" },
    status: "new",
    messages: [
      message(
        "parent",
        "Hello! Is there still space on the 14 Dec camp for my 8-year-old? Also, is pick-up allowed a little after 11am?",
        ago(25 * MINUTE),
      ),
    ],
  }),
  enquiry({
    id: "e2",
    providerId: "p1",
    listingId: "l2",
    parent: { name: "Tunde B.", childAgeBand: "5-6", phoneVerified: true, area: "Ikeja" },
    status: "new",
    messages: [message("parent", "Do you take children who cannot swim yet?", ago(DAY + 3 * HOUR))],
  }),
  enquiry({
    id: "e3",
    providerId: "p1",
    listingId: "l6",
    parent: { name: "Ngozi E.", childAgeBand: "10-12", phoneVerified: false, area: "Yaba" },
    status: "new",
    messages: [message("parent", "What is your policy on pick-up by a relative?", ago(2 * DAY + 5 * HOUR))],
  }),
  enquiry({
    id: "e4",
    providerId: "p1",
    listingId: "l1",
    parent: { name: "Chidi K.", childAgeBand: "7-9", phoneVerified: true, area: "Gbagada" },
    status: "trial_agreed",
    trial: {
      date: "2026-12-14",
      startTime: "09:00",
      durationMinutes: 60,
      venue: "14 Pool Lane, Gbagada Phase 2, Lagos",
      whatToBring: "Swimwear, towel and a water bottle. We provide swim caps.",
    },
    messages: [
      message("parent", "Could my son try a session before we book the camp?", ago(4 * DAY)),
      message(
        "provider",
        "Trial confirmed for Mon 14 Dec, 9:00 – 10:00am at 14 Pool Lane, Gbagada Phase 2. Bring swimwear, a towel and a water bottle.",
        ago(3 * DAY + 20 * HOUR),
        { kind: "trial" },
      ),
    ],
  }),
  enquiry({
    id: "e5",
    providerId: "p1",
    listingId: "l2",
    parent: { name: "Funmi A.", childAgeBand: "5-6", phoneVerified: true, area: "Surulere" },
    status: "awaiting_parent",
    messages: [
      message("parent", "How much is the Saturday club per month?", ago(5 * DAY + 2 * HOUR)),
      message(
        "provider",
        "Hi Funmi, it is ₦20,000 a month, including pool fees and coaching. The price list is attached.",
        ago(5 * DAY),
        { attachment: decemberPrices },
      ),
    ],
  }),
  enquiry({
    id: "e6",
    providerId: "p2",
    listingId: "l3",
    parent: { name: "Bola T.", childAgeBand: "10-12", phoneVerified: true, area: "Jabi" },
    status: "new",
    messages: [message("parent", "Does my daughter need her own laptop?", ago(6 * HOUR))],
  }),
];

const leadIntents: Lead["intent"][] = [
  "book_trial",
  "request_info",
  "join_waitlist",
  "interested",
  "book_trial",
  "interested",
  "interested",
  "request_info",
  "book_trial",
  "interested",
  "join_waitlist",
  "request_info",
  "book_trial",
  "interested",
];
const leadListings = ["l1", "l2", "l1", "l6", "l2", "l2", "l1", "l2", "l1", "l6", "l1", "l1", "l2", "l1"];
const leadNames = [
  "Kemi",
  "Ifeanyi",
  "Zainab",
  "Seyi",
  "Uche",
  "Amaka",
  "Tobi",
  "Halima",
  "Emeka",
  "Nneka",
  "Dayo",
  "Ronke",
  "Musa",
  "Ada",
];
const leadAreas = [
  "Gbagada",
  "Ikeja",
  "Yaba",
  "Magodo",
  "Ojodu",
  "Surulere",
  "Lekki",
  "Gbagada",
  "Ikoyi",
  "Yaba",
  "Gbagada",
  "Ojodu",
  "Ikeja",
  "Lekki",
];
const leadBands = [
  "7-9",
  "5-6",
  "7-9",
  "10-12",
  "5-6",
  "7-9",
  "13-15",
  "5-6",
  "7-9",
  "10-12",
  "7-9",
  "5-6",
  "7-9",
  "7-9",
] as const;

// 14 leads for Bluewave: 12 in the last 30 days and 2 older, as in the designs.
export const seedLeads: Lead[] = leadIntents.map((intent, i) => ({
  id: `ld${i + 1}`,
  providerId: "p1",
  listingId: leadListings[i]!,
  intent,
  parent: {
    name: leadNames[i]!,
    area: leadAreas[i],
    childAgeBand: leadBands[i],
    preferredDays: i % 2 ? "Weekends" : "Weekdays",
  },
  at: ago(i < 12 ? (i * 2 + 0.4) * DAY : (35 + i) * DAY),
}));

// Anonymous visits to Bluewave's listings over the last 30 days. Twelve parents
// tapped to contact them, matching the leads above.
export const seedEvents: TrackedEvent[] = Array.from({ length: 30 }, (_, day) => [
  ...Array.from({ length: 3 + (day % 4) }, (_, n) => ({
    name: "listing_view" as const,
    providerId: "p1",
    listingId: n % 2 ? "l2" : "l1",
    visitorId: `seed-v${day}-${n}`,
    at: ago(day * DAY + n * HOUR + 30 * MINUTE),
  })),
  ...(day < 24 && day % 2 === 0
    ? [
        {
          name: "contact_click" as const,
          providerId: "p1",
          listingId: day % 4 ? "l2" : "l1",
          visitorId: `seed-v${day}-0`,
          at: ago(day * DAY + 45 * MINUTE),
        },
      ]
    : []),
]).flat();
