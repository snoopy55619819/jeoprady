import { THEMES, usePrefs } from "../game/prefs";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { Switch } from "../ui/Field";

export function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const prefs = usePrefs();

  return (
    <Dialog open={open} onClose={onClose} label="Settings" className="max-w-md p-6">
      <h2 className="font-display text-3xl tracking-wide text-accent uppercase">Settings</h2>
      <div className="mt-4 divide-y divide-line/40">
        <Switch
          label="Wrong answers lose points"
          hint="Off for a friendly game. You can flip this mid-game; it applies from the next answer."
          checked={prefs.deductOnWrong}
          onChange={prefs.setDeductOnWrong}
        />
        <Switch label="Sound effects" checked={prefs.sound} onChange={prefs.setSound} />
        <Switch
          label="Animations and snow"
          hint="Turn off on slow laptops or projectors."
          checked={prefs.effects}
          onChange={prefs.setEffects}
        />
        <div className="py-3">
          <span className="block text-sm font-semibold text-ink">Theme</span>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                data-theme={t.id}
                aria-pressed={prefs.theme === t.id}
                onClick={() => prefs.setTheme(t.id)}
                className={`tile tile-ink rounded-xl px-3 py-4 font-display text-xl tracking-wide uppercase ring-offset-2 ring-offset-transparent transition ${prefs.theme === t.id ? "ring-3 ring-accent" : "opacity-80 hover:opacity-100"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-4 flex justify-end">
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      </div>
    </Dialog>
  );
}
