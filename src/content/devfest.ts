/* All copy on the page. Facts come from the DevFest 2027 sponsorship brochure. */

export type FestEvent = {
  name: string;
  kind: "Event" | "Workshop";
  tagline: string;
  /* Fill these in per event. Anything left out stays hidden on the page. */
  details?: string;
  when?: string;
  team?: string;
  prize?: string;
  rules?: string[];
};

const instagram = "https://www.instagram.com/devsrec/";

/** Paste the registration link here: every main button then becomes "Register now". */
const registerUrl: string | null = null;

export const cta = registerUrl
  ? { label: "Register now", href: registerUrl }
  : { label: "Get notified", href: instagram };

export const site = {
  title: "DevFest 2027",
  description:
    "A two-day technical and creative festival by DEVS REC at Rajalakshmi Engineering College, 20 and 21 January 2027. 10 events, 2 workshops, 7 domains.",
  tagline: "Building ideas. Connecting minds. Creating impact.",
  dates: "20-21 January 2027",
  venue: "Rajalakshmi Engineering College",
  email: "devsrec@rajalakshmi.edu.in",
  instagram: { label: "@devsrec", href: instagram },
  nav: [
    { label: "Timeline", href: "#timeline" },
    { label: "Events", href: "#events" },
    { label: "FAQ", href: "#faq" },
  ],
};

export const brief = {
  line: "A community turning ideas into activity.",
  /* The same sentence as it is broken into lines, on wide screens and on phones. */
  lines: ["A community turning", "ideas into activity."],
  narrow: ["A community", "turning ideas", "into activity."],
  copy: "Two days across AI, IoT, cybersecurity, digital forensics, web development, creative design and entrepreneurship.",
  stats: [
    { value: "12", label: "Challenges" },
    { value: "7", label: "Domains" },
    { value: "20+", label: "Departments" },
    { value: "600+", label: "Expected participants" },
  ],
};

export const events: FestEvent[] = [
  { name: "Mindscape", kind: "Event", tagline: "AI Agent Maze Challenge" },
  { name: "Brief to Brand", kind: "Event", tagline: "Creative Branding Challenge" },
  { name: "Code in Motion", kind: "Event", tagline: "Algorithm Explainer Challenge" },
  { name: "Debug or Die", kind: "Event", tagline: "The IoT Bug Hunt" },
  { name: "System Failure", kind: "Event", tagline: "Cyber Incident Simulation" },
  { name: "Design O Mania", kind: "Event", tagline: "Creative Design Sprint" },
  { name: "Frontend Showdown", kind: "Event", tagline: "UI/UX Development Challenge" },
  { name: "Snake & Ladders", kind: "Event", tagline: "Python Logic Challenge" },
  { name: "Startup in a Box", kind: "Event", tagline: "Entrepreneurship Challenge" },
  { name: "Casefile X", kind: "Event", tagline: "Digital Investigation Challenge" },
  { name: "Ethical Hacking", kind: "Workshop", tagline: "Cybersecurity Challenge" },
  { name: "Agentic AI", kind: "Workshop", tagline: "AI Agent Development Challenge" },
];

export const days = [
  { title: "20 January", copy: "Day one. The events begin." },
  { title: "21 January", copy: "Day two. More events, then the valedictory." },
];

export const faq = [
  { q: "When and where is it?", a: "20 and 21 January 2027, at Rajalakshmi Engineering College." },
  { q: "What can I take part in?", a: "Ten events and two workshops, across seven domains from AI and IoT to creative design and entrepreneurship." },
  { q: "Is it only for coders?", a: "No. There are branding, design and entrepreneurship challenges alongside the technical ones, and students from 20+ departments are expected." },
  { q: "Who runs DevFest?", a: "DEVS REC, one of the largest student-led technical communities at Rajalakshmi Engineering College." },
  { q: "How do I hear about updates?", a: "Follow @devsrec on Instagram. Event announcements and updates are posted there." },
];
