/** What a student mail says about its owner: name.initial.2025.aids@rajalakshmi.edu.in */
export const DOMAIN = "rajalakshmi.edu.in";
export const COLLEGE = "RAJALAKSHMI ENGINEERING COLLEGE";
/** Every roll number starts with the college's own code. */
export const CODE = "2116";
/** DevFest 2027 falls in the academic year that began in 2026. */
const SESSION = 2026;

const DEPARTMENTS: Record<string, string> = {
  aids: "Artificial Intelligence and Data Science",
  aiml: "Artificial Intelligence and Machine Learning",
  cse: "Computer Science and Engineering",
  csbs: "Computer Science and Business Systems",
  csd: "Computer Science and Design",
  cs: "Cyber Security",
  cyber: "Cyber Security",
  it: "Information Technology",
  ece: "Electronics and Communication Engineering",
  eee: "Electrical and Electronics Engineering",
  mech: "Mechanical Engineering",
  mct: "Mechatronics Engineering",
  ra: "Robotics and Automation",
  robotics: "Robotics and Automation",
  auto: "Automobile Engineering",
  aero: "Aeronautical Engineering",
  civil: "Civil Engineering",
  chem: "Chemical Engineering",
  bme: "Biomedical Engineering",
  bt: "Biotechnology",
  biotech: "Biotechnology",
  ft: "Food Technology",
};
const YEARS = ["First year", "Second year", "Third year", "Fourth year"];

export type Student = { mail: string; joined: number; year: string; code: string; department: string };

/** Reads the year and the department, or gives nothing if this is not the mail of a current student. */
export function studentOf(mail: string): Student | null {
  const m = mail.trim().toLowerCase().match(/^[a-z][a-z0-9.]*\.(20\d\d)\.([a-z]+)@(.+)$/);
  if (!m || m[3] !== DOMAIN) return null;
  const year = YEARS[SESSION - +m[1]];
  if (!year) return null;
  return { mail: m[0], joined: +m[1], year, code: m[2].toUpperCase(), department: DEPARTMENTS[m[2]] ?? m[2].toUpperCase() };
}
/** The part of a roll number that the mail already gives: 2116 25. */
export const prefixOf = (s: Student) => `${CODE} ${String(s.joined).slice(2)}`;
/** The seven digits a student types. A whole number pasted in loses the part already printed. */
export function rollDigits(typed: string, s: Student) {
  let d = typed.replace(/\D/g, "");
  const yy = String(s.joined).slice(2);
  if (d.length > 7 && d.startsWith(CODE)) d = d.slice(4);
  if (d.length > 7 && d.startsWith(yy)) d = d.slice(2);
  return d.slice(0, 7);
}
