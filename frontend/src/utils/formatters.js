export function formatMetric(value, suffix = "", decimals = 1) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "Unavailable";
  }
  const num = Number(value);
  const formatted = Number.isInteger(num)
    ? num.toLocaleString()
    : num.toFixed(decimals);
  return suffix ? `${formatted} ${suffix}` : formatted;
}

export function formatMinutesToHours(minutes) {
  if (minutes === null || minutes === undefined || Number.isNaN(Number(minutes))) {
    return "Unavailable";
  }
  const mins = Math.round(Number(minutes));
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hrs === 0) return `${rem} min`;
  return rem === 0 ? `${hrs} hr` : `${hrs} hr ${rem} min`;
}

export function formatLabel(slug) {
  if (!slug) return "Not specified";
  return slug
    .replace(/_/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function getTodayISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export function getNowDateTimeLocal() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 16);
}

export function formatWeightUnit(units) {
  return units === "imperial" ? "lbs" : "kg";
}

export function formatHeightUnit(units) {
  return units === "imperial" ? "in" : "cm";
}

export const LIFESTYLE_CATEGORIES = [
  { id: "nutrition", label: "Nutrition & Meals" },
  { id: "physical_activity", label: "Physical Activity" },
  { id: "movement", label: "Movement & Sitting" },
  { id: "sleep", label: "Sleep & Recovery" },
  { id: "hydration", label: "Hydration" },
  { id: "wellness", label: "Wellness & Habits" },
];
