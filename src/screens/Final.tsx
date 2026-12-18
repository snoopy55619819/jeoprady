import { finalComplete } from "../game/rules";
import { useGame, useSession } from "../game/store";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { AnswerStage } from "./final/AnswerStage";
import { CategoryStage } from "./final/CategoryStage";
import { ClueStage } from "./final/ClueStage";
import { FinalShell } from "./final/FinalShell";
import { WagerStage } from "./final/WagerStage";

export function Final() {
  const { game, final } = useSession();

  if (!finalComplete(game.final)) return <NoFinal />;

  switch (final.stage) {
    case "category":
      return <CategoryStage />;
    case "wagers":
      return <WagerStage />;
    case "clue":
      return <ClueStage />;
    case "answer":
      return <AnswerStage />;
  }
}

function NoFinal() {
  const finish = useGame((s) => s.finish);
  const backToBoard = useGame((s) => s.backToBoard);

  return (
    <FinalShell>
      <div className="panel flex max-w-lg flex-col items-center gap-4 rounded-2xl p-8 text-center">
        <p className="text-xl font-bold">This game doesn't have a Final Jeopardy clue.</p>
        <p className="text-muted">Head straight to the results, or go back and keep playing.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button onClick={backToBoard}>
            <Icon name="arrowLeft" className="size-4" />
            Back to board
          </Button>
          <Button variant="primary" onClick={finish}>
            <Icon name="star" className="size-4" />
            See results
          </Button>
        </div>
      </div>
    </FinalShell>
  );
}
