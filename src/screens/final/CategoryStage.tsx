import { useGame, useSession } from "../../game/store";
import { Button } from "../../ui/Button";
import { Icon } from "../../ui/Icon";
import { CategoryCard, FinalShell } from "./FinalShell";

export function CategoryStage() {
  const { game } = useSession();
  const setFinalStage = useGame((s) => s.setFinalStage);
  const backToBoard = useGame((s) => s.backToBoard);

  return (
    <FinalShell
      stage="category"
      footer={
        <Button variant="ghost" size="sm" onClick={backToBoard}>
          <Icon name="arrowLeft" className="size-4" />
          Back to board
        </Button>
      }
    >
      <p className="animate-fade-in text-lg font-semibold tracking-[0.3em] text-muted uppercase">Today's category is</p>
      <div className="animate-pop-in flex w-full justify-center [animation-delay:250ms]">
        <CategoryCard category={game.final.category} />
      </div>
      <Button
        variant="primary"
        size="lg"
        className="animate-rise h-14 px-10 text-lg [animation-delay:600ms]"
        onClick={() => setFinalStage("wagers")}
      >
        Take wagers
        <Icon name="arrowRight" />
      </Button>
    </FinalShell>
  );
}
