import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ThemeName = "winter" | "classic";

export const THEMES: { id: ThemeName; label: string }[] = [
  { id: "winter", label: "Winter" },
  { id: "classic", label: "Classic" },
];

interface PrefsState {
  theme: ThemeName;
  deductOnWrong: boolean;
  sound: boolean;
  effects: boolean;
  hideWagers: boolean;
  randomDoubles: boolean;
  lastPlayerNames: string[];
  setTheme: (theme: ThemeName) => void;
  setDeductOnWrong: (on: boolean) => void;
  setSound: (on: boolean) => void;
  setEffects: (on: boolean) => void;
  setHideWagers: (on: boolean) => void;
  setRandomDoubles: (on: boolean) => void;
  rememberPlayerNames: (names: string[]) => void;
}

export const usePrefs = create<PrefsState>()(
  persist(
    (set) => ({
      theme: "winter",
      deductOnWrong: false,
      sound: true,
      effects: true,
      hideWagers: false,
      randomDoubles: true,
      lastPlayerNames: ["Player 1", "Player 2", "Player 3"],
      setTheme: (theme) => set({ theme }),
      setDeductOnWrong: (deductOnWrong) => set({ deductOnWrong }),
      setSound: (sound) => set({ sound }),
      setEffects: (effects) => set({ effects }),
      setHideWagers: (hideWagers) => set({ hideWagers }),
      setRandomDoubles: (randomDoubles) => set({ randomDoubles }),
      rememberPlayerNames: (lastPlayerNames) => set({ lastPlayerNames }),
    }),
    { name: "jeopardy-prefs", version: 1 },
  ),
);
