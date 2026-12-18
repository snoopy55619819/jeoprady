import type { BoardRound, ClueRef, RoundIndex } from "../../game/types";
import { TextInput } from "../../ui/Field";
import { Icon } from "../../ui/Icon";
import { ClueCard } from "./ClueCard";
import { categoryInputId, doubleCount } from "./draft";

function DoubleHint({ count }: { count: number }) {
  if (count === 1 || count === 2) return null;
  return (
    <p className="mb-4 flex items-center gap-2 rounded-lg border border-line bg-black/20 px-3 py-2 text-sm text-muted">
      <Icon name="star" className="size-4 shrink-0 text-festive" />
      {count === 0
        ? "No double points clue in this round yet. One per round is typical: open a clue and flip “Double points”."
        : `${count} double points clues in this round. One per round is typical.`}
    </p>
  );
}

export function RoundGrid({
  round,
  index,
  onRename,
  onOpen,
}: {
  round: BoardRound;
  index: RoundIndex;
  onRename: (category: number, name: string) => void;
  onOpen: (ref: ClueRef) => void;
}) {
  return (
    <div className="animate-rise">
      <DoubleHint count={doubleCount(round)} />
      <div className="grid gap-x-3 gap-y-6 sm:grid-cols-2 lg:grid-cols-6">
        {round.categories.map((category, c) => (
          <section key={c} className="flex flex-col gap-2">
            <TextInput
              id={categoryInputId(index, c)}
              value={category.name}
              placeholder={`Category ${c + 1}`}
              aria-label={`Category ${c + 1} name`}
              onChange={(e) => onRename(c, e.target.value)}
              className="h-12 text-center font-display text-lg tracking-wide uppercase"
            />
            {category.clues.map((clue, q) => (
              <ClueCard
                key={q}
                clue={clue}
                category={category.name}
                onOpen={() => onOpen({ round: index, category: c, row: q })}
              />
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
