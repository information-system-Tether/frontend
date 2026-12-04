import runIcon from "../assets/run.svg";
import walkIcon from "../assets/walk.svg";
import powerIcon from "../assets/power.svg";
import bikeIcon from "../assets/bike.svg";
import swimIcon from "../assets/swim.svg";
import yogaIcon from "../assets/yoga.svg";
import { shiftISODate, todayISO } from "./date";

export const WORKOUT_TYPES = [
  { id: "run", label: "Бег", icon: runIcon, caloriesPerMinute: 10 },
  { id: "walk", label: "Ходьба", icon: walkIcon, caloriesPerMinute: 7 },
  { id: "power", label: "Силовая", icon: powerIcon, caloriesPerMinute: 8 },
  { id: "bike", label: "Велосипед", icon: bikeIcon, caloriesPerMinute: 9 },
  { id: "swim", label: "Плавание", icon: swimIcon, caloriesPerMinute: 11 },
  { id: "yoga", label: "Йога", icon: yogaIcon, caloriesPerMinute: 4 },
];

const STORAGE_PREFIX = "tether.workouts";

const storageKey = (userId) => `${STORAGE_PREFIX}.${userId || "guest"}`;

const readAll = (userId) => {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
};

const writeAll = (userId, data) => {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(data));
  } catch {
    /* localStorage может быть недоступен в приватном режиме */
  }
};

export const getWorkoutType = (typeId) =>
  WORKOUT_TYPES.find((type) => type.id === typeId) || WORKOUT_TYPES[0];

export const getWorkoutsForDate = (userId, date = todayISO()) => {
  const items = readAll(userId)[date];
  return Array.isArray(items) ? items : [];
};

export const getWorkoutsForLastDays = (userId, days = 7) => {
  const all = readAll(userId);
  const result = [];

  for (let offset = 0; offset < days; offset += 1) {
    const date = shiftISODate(-offset);
    const items = Array.isArray(all[date]) ? all[date] : [];
    items.forEach((item) => result.push({ ...item, date }));
  }

  return result;
};

export const addWorkout = (userId, workout, date = todayISO()) => {
  const all = readAll(userId);
  const items = Array.isArray(all[date]) ? all[date] : [];
  const item = {
    id:
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    type: workout.type,
    title: workout.title,
    duration: Number(workout.duration),
    time: workout.time,
    calories: Number(workout.calories),
    createdAt: new Date().toISOString(),
  };

  all[date] = [...items, item];
  writeAll(userId, all);
  return item;
};

export const deleteWorkout = (userId, id, date = todayISO()) => {
  const all = readAll(userId);
  const items = Array.isArray(all[date]) ? all[date] : [];
  all[date] = items.filter((item) => item.id !== id);
  writeAll(userId, all);
};
