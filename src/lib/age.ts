import { MIN_AGE } from "./constants";

export function calcAge(birthdate: string | Date, now = new Date()): number {
  const d = typeof birthdate === "string" ? new Date(birthdate) : birthdate;
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age -= 1;
  return age;
}

export function isAdult(birthdate: string | Date, now = new Date()): boolean {
  return calcAge(birthdate, now) >= MIN_AGE;
}

export function maxBirthdateForAdult(now = new Date()): string {
  const d = new Date(now);
  d.setFullYear(d.getFullYear() - MIN_AGE);
  return d.toISOString().slice(0, 10);
}
