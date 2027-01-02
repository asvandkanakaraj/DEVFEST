/*
 * The twelve events. Names and taglines are from the brochure, the times from the organisers. Everything
 * else is SAMPLE text that stands in until the real details arrive; while `sampleDetails` is true the
 * pages say so. lib/slots.ts reads `when` to find events that overlap, so keep its form.
 */
export const sampleDetails = true;

export type FestEvent = {
  /** The backend's number for it. While it is missing the event is found by its name. */
  id?: number;
  slug: string;
  name: string;
  kind: "Event" | "Workshop";
  tagline: string;
  about: [lead: string, ...more: string[]];
  when: string;
  where: string;
  /** People per entry. */
  team: { min: number; max: number };
  /** Rupees per entry; 0 is free. */
  fee: number;
  prize?: string;
  rounds: { title: string; time: string; copy: string }[];
  rules: string[];
  bring: string[];
  judged: string[];
};

const DAY1 = "20 January 2027", DAY2 = "21 January 2027";

export const events: FestEvent[] = [
  {
    slug: "mindscape", name: "Mindscape", kind: "Event", tagline: "AI Agent Maze Challenge",
    about: [
      "Build an AI agent, drop it into a maze it has never seen, and let it find its own way out.",
      "You get a simple agent interface, a practice maze and time to train or tune. Your agent sees only the cells around it, so it has to remember, plan and recover from dead ends. Any approach is welcome, from classic search to a learned policy.",
      "Once a run starts, hands are off the keyboard. The maze changes every round and gets meaner each time.",
    ],
    when: `${DAY1}, 9:00 AM to 1:00 PM`, where: "AI Lab", team: { min: 1, max: 3 }, fee: 200, prize: "₹6,000",
    rounds: [
      { title: "Warm-up maze", time: "45 min", copy: "Connect your agent to the interface and get it through a small open maze." },
      { title: "Blind run", time: "60 min", copy: "A larger maze, revealed only when the clock starts. Two attempts, best one counts." },
      { title: "The shifting maze", time: "45 min", copy: "The best eight teams face walls that move while the agent is inside." },
    ],
    rules: ["The agent must act on its own once a run starts.", "Open-source libraries are allowed. Finished maze solvers are not.", "Each team submits its code before the final round.", "Runs longer than five minutes are stopped."],
    bring: ["A laptop with Python 3.10 or newer", "Charger and extension cord", "College ID card"],
    judged: ["Steps taken to reach the exit", "Time per run", "How clearly you explain the approach"],
  },
  {
    slug: "brief-to-brand", name: "Brief to Brand", kind: "Event", tagline: "Creative Branding Challenge",
    about: [
      "One client brief. A few hours. Walk out with a brand people would remember.",
      "Every team opens the same sealed brief from an imaginary client. You decide what the brand stands for, then give it a name, a mark, a voice and one campaign that proves it works outside a slide deck.",
      "You do not need to be a designer. Strong teams mix someone who draws, someone who writes and someone who argues well.",
    ],
    when: `${DAY1}, 1:15 PM to 4:15 PM`, where: "Design Studio", team: { min: 2, max: 4 }, fee: 200, prize: "₹6,000",
    rounds: [
      { title: "Crack the brief", time: "45 min", copy: "Turn the brief into one sentence that says who the brand is for and why it matters." },
      { title: "Build the brand", time: "150 min", copy: "Name, logo, colours, tone of voice, and one campaign piece." },
      { title: "Pitch the client", time: "5 min each", copy: "Present to the panel as if they were paying for it, then answer their questions." },
    ],
    rules: ["All work is made during the event.", "Stock images are fine if you credit them. Copied logos are not.", "Any design tool is allowed.", "Every member speaks in the pitch."],
    bring: ["A laptop with your design tools installed", "Sketchbook and pens", "College ID card"],
    judged: ["How well the idea answers the brief", "Craft of the identity", "Strength of the campaign", "The pitch itself"],
  },
  {
    slug: "code-in-motion", name: "Code in Motion", kind: "Event", tagline: "Algorithm Explainer Challenge",
    about: [
      "Take an algorithm most people skip over and make a room full of strangers understand it.",
      "Draw one algorithm from the bowl. Then build something that shows it working: an animation, an interactive page, a physical demo, anything that moves. The goal is that a first-year student gets it in three minutes.",
      "Correctness matters, but clarity wins.",
    ],
    when: `${DAY1}, 9:00 AM to 12:45 PM`, where: "Seminar Hall 1", team: { min: 1, max: 2 }, fee: 200, prize: "₹5,000",
    rounds: [
      { title: "The draw", time: "15 min", copy: "Pick an algorithm at random. One swap is allowed." },
      { title: "Make it move", time: "150 min", copy: "Build your explanation with any tool you like." },
      { title: "Three minutes", time: "3 min each", copy: "Explain it live to the judges and a student audience, who vote too." },
    ],
    rules: ["The visual must be your own work, made during the event.", "Libraries for animation and charts are allowed.", "No reading from slides.", "Going over three minutes costs points."],
    bring: ["A laptop", "HDMI adapter if you need one", "College ID card"],
    judged: ["Accuracy", "Clarity for a beginner", "Originality of the visual", "Audience vote"],
  },
  {
    slug: "debug-or-die", name: "Debug or Die", kind: "Event", tagline: "The IoT Bug Hunt",
    about: [
      "The device worked yesterday. Today it is lying to you. Find out why before the timer does.",
      "Each table has a small IoT kit that has been broken on purpose. Some faults are in the wiring, some in the firmware, some in the messages between them. Fix one and the next unlocks.",
      "You need patience, a multimeter and a healthy distrust of everything that looks fine.",
    ],
    when: `${DAY1}, 9:00 AM to 1:10 PM`, where: "IoT Lab", team: { min: 2, max: 3 }, fee: 200, prize: "₹6,000",
    rounds: [
      { title: "Bench check", time: "30 min", copy: "A quick quiz on circuits, sensors and reading serial logs." },
      { title: "The hunt", time: "90 min", copy: "Five planted faults, each harder than the last. Hints cost points." },
      { title: "Sudden death", time: "20 min", copy: "The top four teams race to revive the same dead device." },
    ],
    rules: ["Use only the parts and tools on your table.", "Do not swap components with other teams.", "Log every fault you fix, with its cause.", "Damaging a kit ends your run."],
    bring: ["A laptop with the Arduino IDE installed", "A USB data cable", "College ID card"],
    judged: ["Faults fixed", "Time taken", "Quality of the fault log"],
  },
  {
    slug: "system-failure", name: "System Failure", kind: "Event", tagline: "Cyber Incident Simulation",
    about: [
      "It is 2 AM, the servers are down, and someone is still inside. You are the response team.",
      "A simulated company is under attack and you get what a real team would get: noisy logs, worried messages and not enough time. Work out what happened, contain it, and decide what to tell people.",
      "Everything runs in a closed simulation. You will need technical skill, but also calm and a clear chain of command.",
    ],
    when: `${DAY1}, 1:15 PM to 3:45 PM`, where: "Cyber Security Lab", team: { min: 3, max: 4 }, fee: 200, prize: "₹8,000",
    rounds: [
      { title: "First alert", time: "30 min", copy: "Read the evidence and decide what is real and what is noise." },
      { title: "Contain it", time: "90 min", copy: "New events arrive as you act. Every choice has a cost." },
      { title: "The briefing", time: "7 min each", copy: "Explain the incident to a board that does not speak in acronyms." },
    ],
    rules: ["Stay inside the simulation. Real systems are off limits.", "Each member takes one role and keeps it.", "Keep a timeline of every decision.", "The organisers' call on the simulation is final."],
    bring: ["One laptop per member", "Notebook", "College ID card"],
    judged: ["Speed of containment", "Correct reading of the attack", "Quality of decisions", "The final briefing"],
  },
  {
    slug: "design-o-mania", name: "Design O Mania", kind: "Event", tagline: "Creative Design Sprint",
    about: [
      "Three prompts, three short sprints, one consistent hand behind all of them.",
      "Each sprint opens with a new prompt and a new limit: two colours only, no images, one shape. The limits are the point. They show how you think when the easy options are gone.",
      "Work on paper, on screen or both. What counts is the idea and how cleanly you finish it.",
    ],
    when: `${DAY2}, 9:00 AM to 11:30 AM`, where: "Design Studio", team: { min: 1, max: 1 }, fee: 100, prize: "₹5,000",
    rounds: [
      { title: "Two colours", time: "40 min", copy: "A poster with two colours and nothing else to hide behind." },
      { title: "No images", time: "40 min", copy: "Tell a story using type alone." },
      { title: "One shape", time: "50 min", copy: "Finalists build a full composition from a single repeated shape." },
    ],
    rules: ["This is a solo event.", "Start every piece from a blank canvas.", "Generated images are not allowed.", "Hand in before the bell. Late files are not judged."],
    bring: ["A laptop or tablet with your tools", "Your own drawing materials if you work by hand", "College ID card"],
    judged: ["Idea", "Use of the limit", "Composition and finish"],
  },
  {
    slug: "frontend-showdown", name: "Frontend Showdown", kind: "Event", tagline: "UI/UX Development Challenge",
    about: [
      "Design it, build it and ship it to a browser before the hall empties.",
      "You start with a user problem, not a mock-up. Sketch the flow, choose what to leave out, then build a working interface that someone else can use without your help.",
      "At the end a stranger gets your screen and one task. What they do next decides a big part of your score.",
    ],
    when: `${DAY2}, 9:00 AM to 1:00 PM`, where: "Computer Lab 2", team: { min: 1, max: 2 }, fee: 200, prize: "₹7,000",
    rounds: [
      { title: "Sketch", time: "40 min", copy: "Turn the problem into a flow and get it past a mentor." },
      { title: "Build", time: "180 min", copy: "Any framework, any styling approach. It has to run in a browser." },
      { title: "Stranger test", time: "10 min each", copy: "Someone who has never seen it tries to finish the task." },
    ],
    rules: ["Frameworks and component libraries are allowed. Finished templates are not.", "Commit your work to a repository as you go.", "It must work on a phone-sized screen.", "Use only the assets you make or credit."],
    bring: ["A laptop set up for your framework", "A GitHub account", "College ID card"],
    judged: ["Success in the stranger test", "Visual quality", "Behaviour on small screens", "Accessibility"],
  },
  {
    slug: "snake-and-ladders", name: "Snake, Ladder & Syntax", kind: "Event", tagline: "Python Logic Challenge",
    about: [
      "The board you grew up with, except every square is a Python problem.",
      "Roll the dice and solve what you land on. A correct answer climbs the ladder. A wrong one meets the snake. Problems range from reading a short snippet to writing a function that survives hidden tests.",
      "Luck decides where you land. Logic decides whether you stay there.",
    ],
    when: `${DAY2}, 12:30 PM to 3:00 PM`, where: "Computer Lab 1", team: { min: 1, max: 2 }, fee: 200, prize: "₹4,000",
    rounds: [
      { title: "Qualifier", time: "30 min", copy: "Twenty short questions on reading and predicting Python code." },
      { title: "The board", time: "75 min", copy: "Tables of four teams play at the same time. The first two home move on." },
      { title: "Final climb", time: "30 min", copy: "One large board on the big screen, harder squares, live audience." },
    ],
    rules: ["Python only, standard library only.", "No internet and no phones during play.", "Each square has a three-minute limit.", "You may skip one square per game."],
    bring: ["College ID card", "Nothing else. Machines are provided."],
    judged: ["Position on the board", "Correct answers", "Time, if teams are tied"],
  },
  {
    slug: "startup-in-a-box", name: "Startup in a Box", kind: "Event", tagline: "Entrepreneurship Challenge",
    about: [
      "Open the box. Whatever is inside, build a business around it by the afternoon.",
      "Each box holds a random object, a customer and a budget. Your team finds the problem worth solving, works out who would pay for it, and builds a pitch that holds up when the panel starts doing the maths.",
      "Bring people from different departments. The best teams rarely all study the same thing.",
    ],
    when: `${DAY2}, 9:00 AM to 12:30 PM`, where: "Incubation Centre", team: { min: 3, max: 5 }, fee: 200, prize: "₹8,000",
    rounds: [
      { title: "Unboxing", time: "45 min", copy: "Open the box, choose the problem, and defend it to a mentor." },
      { title: "Make it add up", time: "105 min", copy: "Customers, costs, price, and the first thing you would build." },
      { title: "The pitch", time: "6 min each", copy: "Four minutes to pitch, two minutes of questions." },
    ],
    rules: ["You must use all three things in the box.", "Bring no slides made before the event.", "State where your numbers come from.", "All members must be present for the pitch."],
    bring: ["At least one laptop per team", "College ID card"],
    judged: ["Size and truth of the problem", "Business model", "Use of the box", "Answers to the panel"],
  },
  {
    slug: "casefile-x", name: "Casefile X", kind: "Event", tagline: "Digital Investigation Challenge",
    about: [
      "A file has gone missing, everyone has an alibi, and the metadata disagrees with all of them.",
      "You receive a sealed case: disk images, chat exports, photos and a few things that seem to mean nothing. Follow the digital trail, rebuild the timeline and name who did it, with evidence to back it up.",
      "The case is fictional. The techniques are not.",
    ],
    when: `${DAY1}, 1:00 PM to 3:45 PM`, where: "Cyber Security Lab", team: { min: 2, max: 3 }, fee: 200, prize: "₹6,000",
    rounds: [
      { title: "The scene", time: "30 min", copy: "Collect evidence without changing it. Mistakes here follow you." },
      { title: "The trail", time: "90 min", copy: "Recover, decode and connect. Three clues are false leads." },
      { title: "The accusation", time: "5 min each", copy: "Present your timeline and name the culprit." },
    ],
    rules: ["Work only on the evidence copies you are given.", "Free and open-source tools are allowed.", "Every claim needs a piece of evidence.", "Do not discuss the case with other teams."],
    bring: ["A laptop with at least 20 GB free", "College ID card"],
    judged: ["Correct culprit and timeline", "Quality of evidence", "Clarity of the report"],
  },
  {
    slug: "ethical-hacking", name: "Ethical Hacking", kind: "Workshop", tagline: "Cybersecurity Challenge",
    about: [
      "Learn how attackers think, on machines that were built to be broken into.",
      "A guided, hands-on session that starts with the ground rules: permission, scope and the law. From there you map a target, find a weakness, use it, and then write it up the way a professional would.",
      "No experience is needed. If you can use a terminal, you can follow along. It ends with a short challenge to try it on your own.",
    ],
    when: `${DAY1}, 1:20 PM to 4:00 PM`, where: "Cyber Security Lab", team: { min: 1, max: 1 }, fee: 150,
    rounds: [
      { title: "Ground rules", time: "30 min", copy: "What makes hacking ethical, and how to set up a safe lab." },
      { title: "Guided attack", time: "90 min", copy: "Scan, find and exploit a flaw in a practice machine, step by step." },
      { title: "Solo challenge", time: "45 min", copy: "A fresh machine and three flags to find on your own." },
    ],
    rules: ["Attack only the practice machines.", "Never use these techniques on systems you do not have permission to test.", "Seats are limited. Register first.", "Be on time. The setup is not repeated."],
    bring: ["A laptop with at least 8 GB of memory", "VirtualBox, already installed", "College ID card"],
    judged: ["Reading a target before touching it", "Finding and proving a common flaw", "Writing a report others can act on"],
  },
  {
    slug: "agentic-ai", name: "Agentic AI", kind: "Workshop", tagline: "AI Agent Development Challenge",
    about: [
      "Go from a chat box to an agent that plans, uses tools and finishes a job.",
      "In one session you build a working agent from scratch: give it a goal, connect real tools, add memory, and put limits on what it may do. You will also see how agents fail, and how to catch it.",
      "Basic Python is enough. You leave with code that runs and a challenge to extend it.",
    ],
    when: `${DAY2}, 12:15 PM to 3:00 PM`, where: "AI Lab", team: { min: 1, max: 1 }, fee: 150,
    rounds: [
      { title: "The loop", time: "45 min", copy: "Write the plan, act and observe cycle that every agent runs on." },
      { title: "Tools and memory", time: "75 min", copy: "Let it search, calculate and remember what it already tried." },
      { title: "Your own agent", time: "60 min", copy: "Point it at a task you choose and show it to the room." },
    ],
    rules: ["Keep your API keys private.", "Agents run only in the sandbox provided.", "Seats are limited. Register first.", "Help your neighbour if you finish early."],
    bring: ["A laptop with Python 3.10 or newer", "A code editor", "College ID card"],
    judged: ["How an agent loop works", "Connecting tools safely", "Testing an agent and spotting failures"],
  },
];

export const hrefOf = (i: number) => `/events/${events[i].slug}`;
/** Which event a path belongs to, or -1. */
export const eventAt = (path: string) => events.findIndex((_, i) => hrefOf(i) === path);
export const feeOf = ({ fee, team }: FestEvent) => (fee ? `₹${fee}${team.max > 1 ? " per team" : ""}` : "Free");
export const teamOf = ({ team: { min, max } }: FestEvent) => (max === 1 ? "Solo" : min === max ? `${min} people` : `${min} to ${max} people`);
