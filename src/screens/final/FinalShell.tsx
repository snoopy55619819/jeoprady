import type { ReactNode } from "react";
import type { FinalStage } from "../../game/types";
import { Icon } from "../../ui/Icon";

const STAGES: { id: FinalStage; label: string }[] = [
  { id: "category", label: "Category" },
  { id: "wagers", label: "Wagers" },
  { id: "clue", label: "Clue" },
  { id: "answer", label: "Answer" },
];

interface FinalShellProps {
  stage?: FinalStage;
  children: ReactNode;
  footer?: ReactNode;
}

export function FinalShell({ stage, children, footer }: FinalShellProps) {
  const current = STAGES.findIndex((s) => s.id === stage);
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center gap-4 px-4 py-3 sm:px-8">
      <header className="flex flex-col items-center gap-2">
        <h1 className="flex items-center gap-3 font-display text-3xl tracking-wide text-accent uppercase">
          <Icon name="star" className="size-6 text-festive" />
          Final Jeopardy
          <Icon name="star" className="size-6 text-festive" />
        </h1>
        {stage && (
          <ol className="flex items-center gap-1.5 text-sm font-semibold tracking-wider uppercase sm:gap-2">
            {STAGES.map((s, i) => (
              <li
                key={s.id}
                aria-current={i === current ? "step" : undefined}
                className={`rounded-full px-3 py-0.5 transition ${
                  i === current ? "bg-accent text-accent-ink" : i < current ? "bg-raised text-ink" : "text-muted"
                }`}
              >
                {s.label}
              </li>
            ))}
          </ol>
        )}
      </header>
      <section className="flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-4">{children}</section>
      {footer && <footer className="flex w-full flex-wrap items-center justify-center gap-3">{footer}</footer>}
    </div>
  );
}

export function CategoryCard({ category, size = "lg" }: { category: string; size?: "lg" | "sm" }) {
  return (
    <div
      className={`tile w-full shrink-0 rounded-2xl text-center ${
        size === "lg" ? "max-w-4xl px-8 py-12 sm:py-16" : "max-w-3xl px-6 py-2.5"
      }`}
    >
      <p
        className={`tile-ink font-display tracking-wide break-words uppercase ${
          size === "lg" ? "text-5xl sm:text-7xl" : "text-2xl"
        }`}
      >
        {category}
      </p>
    </div>
  );
}
