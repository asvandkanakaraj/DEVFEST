export const DOMAIN = "rajalakshmi.edu.in";

/** A student mail looks like name.initial.2025.aids@rajalakshmi.edu.in */
export const isStudentMail = (mail: string) => new RegExp(`^[a-z][a-z0-9.]*\\.20\\d\\d\\.[a-z]+@${DOMAIN.replace(/\./g, "\\.")}$`).test(mail);
