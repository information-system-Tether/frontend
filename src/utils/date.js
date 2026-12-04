const pad = (value) => String(value).padStart(2, "0");

const toDate = (value) => {
  if (value instanceof Date) {
    return value;
  }
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
  }
  if (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}T/.test(value) &&
    !/[zZ]$|[+-]\d{2}:?\d{2}$/.test(value)
  ) {
    // SQLite отдаёт время без часового пояса, но хранит его в UTC.
    return new Date(`${value}Z`);
  }
  return new Date(value);
};

export const toLocalISODate = (value = new Date()) => {
  const date = toDate(value);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

export const todayISO = () => toLocalISODate(new Date());

export const shiftISODate = (days, from = new Date()) => {
  const date = toDate(from);
  date.setDate(date.getDate() + days);
  return toLocalISODate(date);
};

export const formatDayMonth = (value) =>
  new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long" }).format(toDate(value));

export const formatWeekdayDayMonth = (value) => {
  const formatted = new Intl.DateTimeFormat("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(toDate(value));
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
};

export const formatShortDate = (value) => {
  const date = toDate(value);
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
};

export const formatWeekdayShort = (value) => {
  const formatted = new Intl.DateTimeFormat("ru-RU", { weekday: "short" }).format(toDate(value));
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
};

export const formatDateRange = (startValue, endValue) => {
  const start = toDate(startValue);
  const end = toDate(endValue);
  const sameMonth = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
  const month = new Intl.DateTimeFormat("ru-RU", { month: "long" }).format(end);

  return sameMonth
    ? `${start.getDate()}–${end.getDate()} ${month}`
    : `${formatDayMonth(start)} — ${formatDayMonth(end)}`;
};


export const formatTime = (value) =>
  new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit" }).format(toDate(value));

export const round1 = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number * 10) / 10 : 0;
};

export const round0 = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number) : 0;
};

/**
 * Локальная дата из ISO-строки с временем (учёт часового пояса).
 */
export const localDateFromTimestamp = (value) => toDate(value);
