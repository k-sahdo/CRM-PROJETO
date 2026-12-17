const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});

const brlCompact = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});

export const formatMoney = (value: number) => brl.format(value);

/** "R$ 508 mil" instead of "R$ 508.100", for places where space is short. */
export const formatMoneyShort = (value: number) =>
  value < 10_000 ? brl.format(value) : brlCompact.format(value);

const dateFormat = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });
const longDate = new Intl.DateTimeFormat("pt-BR", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

/** Dates from the API are plain "YYYY-MM-DD"; parse them as local dates. */
export function parseDay(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export const formatDay = (value: string) => dateFormat.format(parseDay(value)).replace(".", "");

const monthShort = new Intl.DateTimeFormat("pt-BR", { month: "short" });

/** Day and abbreviated month apart, for calendar-style labels. */
export const splitDay = (value: string) => {
  const date = parseDay(value);
  return { day: date.getDate(), month: monthShort.format(date).replace(".", "") };
};

export const formatToday = (date = new Date()) => {
  const text = longDate.format(date);
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export function daysUntil(value: string, today = new Date()) {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((parseDay(value).getTime() - start.getTime()) / 864e5);
}

export function describeDue(value: string) {
  const days = daysUntil(value);
  if (days === 0) return "hoje";
  if (days === 1) return "amanhã";
  if (days > 1) return `em ${days} dias`;
  if (days === -1) return "ontem";
  return `há ${-days} dias`;
}

export const fullName = (person: { first_name: string; last_name: string }) =>
  `${person.first_name} ${person.last_name}`;

export const initials = (person: { first_name: string; last_name: string }) =>
  `${person.first_name[0] ?? ""}${person.last_name[0] ?? ""}`.toUpperCase();

/** Formats digits as a Brazilian phone while the user types. */
export function maskPhone(raw: string) {
  const digits = raw.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 2) return digits.length ? `(${digits}` : "";
  const ddd = digits.slice(0, 2);
  const rest = digits.slice(2);
  if (rest.length <= 4) return `(${ddd}) ${rest}`;
  const split = rest.length === 9 ? 5 : 4;
  return `(${ddd}) ${rest.slice(0, split)}-${rest.slice(split)}`;
}

export const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
