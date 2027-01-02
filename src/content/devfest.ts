/* All copy of the main page. The events and their pages are in events.ts. */

export const site = {
  title: "DevFest 2027",
  description:
    "Register for DevFest 2027: 10 events and 2 workshops over two days, by DEVS REC at Rajalakshmi Engineering College, 20 and 21 January 2027.",
  tagline: "Building ideas. Connecting minds. Creating impact.",
  /* Where students sign in on the main DEVS REC website; it goes into the invitation text. */
  main: "https://devsrec.com/signin/",
  email: "devsrec@rajalakshmi.edu.in",
  instagram: { label: "@devsrec", href: "https://www.instagram.com/devsrec/" },
  nav: [
    { label: "My tickets", href: "/profile/tickets/" },
    { label: "Events", href: "/#events" },
    { label: "Event schedule", href: "/#schedule" },
  ],
};

export const brief = {
  line: "A community turning ideas into activity.",
  /* The same sentence as it is broken into lines, on wide screens and on phones. */
  lines: ["A community turning", "ideas into activity."],
  narrow: ["A community", "turning ideas", "into activity."],
  copy: "Two days of AI, IoT, cybersecurity, web development, design and entrepreneurship. Find your event, bring your team, and register.",
  stats: [
    { value: "12", label: "Challenges" },
    { value: "20+", label: "Departments" },
  ],
};

export const days = [
  { title: "20 January", copy: "Day one. The events begin." },
  { title: "21 January", copy: "Day two. More events, then the valedictory." },
];

/* The order matches the pictures in pixel-board.ts. */
export const faq = [
  { q: "How do I register?", a: "Open an event and get your ticket on its page. You sign in with your Rajalakshmi mail on the DEVS REC website." },
  { q: "When and where is it?", a: "20 and 21 January 2027, at Rajalakshmi Engineering College." },
  { q: "What can I take part in?", a: "Ten events and two workshops, from AI and IoT to creative design and entrepreneurship." },
  { q: "Do I need a team?", a: "It depends on the event. Each event page shows the team size. The leader registers and sends requests, and teammates accept them on the DEVS REC website." },
  { q: "Is it only for coders?", a: "No. There are branding, design and entrepreneurship challenges alongside the technical ones." },
  { q: "Who runs DevFest?", a: "DEVS REC, a student-led technical community at Rajalakshmi Engineering College." },
  { q: "How do I hear about updates?", a: "Follow @devsrec on Instagram. Event announcements and updates are posted there." },
];
