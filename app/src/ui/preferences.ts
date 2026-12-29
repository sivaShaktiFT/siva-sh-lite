export type Mark = { id: string; path: string; name: string };
export const sourceSizes = [14, 16, 18, 20, 24, 30, 36];
export const defaults = {
  dark: false,
  focus: false,
  mono: false,
  wide: false,
  settingsOpen: true,
  sourceSize: 24,
  english: true,
};
export type Preferences = typeof defaults;

function safeMark(value: unknown): value is Mark {
  const m = value as Mark;
  return (
    !!m &&
    typeof m.name === "string" &&
    typeof m.id === "string" &&
    typeof m.path === "string" &&
    m.path.startsWith("/") &&
    !m.path.startsWith("//")
  );
}

type Saved = { prefs: Preferences; marks: Mark[]; recent: Mark | null };
const storageKey = "siva-lite.public.1";

export function restorePreferences(saved: unknown, dark: boolean): Preferences {
  const prefs = { ...defaults, dark };
  if (!saved || typeof saved !== "object") return prefs;
  const values = saved as Record<string, unknown>;
  for (const key of Object.keys(defaults) as (keyof Preferences)[]) {
    const value = values[key];
    if (key !== "sourceSize" && typeof value === "boolean") prefs[key] = value;
  }
  const pixels = values.sourceSize;
  if (typeof pixels === "number" && sourceSizes.includes(pixels))
    prefs.sourceSize = pixels;
  // The previous large-text switch displayed the original at 30px.
  else if (pixels === undefined && values.large === true) prefs.sourceSize = 30;
  return prefs;
}

export function loadPreferences(): Saved {
  const dark = matchMedia("(prefers-color-scheme: dark)").matches;
  const state: Saved = {
    prefs: { ...defaults, dark },
    marks: [],
    recent: null,
  };
  try {
    const user = JSON.parse(localStorage.getItem(storageKey) ?? "{}");
    state.prefs = restorePreferences(user?.prefs, dark);
    if (Array.isArray(user?.marks)) state.marks = user.marks.filter(safeMark);
    if (safeMark(user?.recent)) state.recent = user.recent;
  } catch {
    /* Storage may be disabled. */
  }
  return state;
}

export function savePreferences({ prefs, marks, recent }: Saved) {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ prefs, marks, recent }));
  } catch {
    /* In-memory settings still work. */
  }
}
