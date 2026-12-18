import type { FinalClue } from "../../game/types";
import { TextArea, TextInput } from "../../ui/Field";
import { FieldLabel } from "./FieldLabel";
import { MediaField } from "./MediaField";

export function FinalForm({ final, onChange }: { final: FinalClue; onChange: (patch: Partial<FinalClue>) => void }) {
  return (
    <section className="panel animate-rise mx-auto grid max-w-4xl gap-6 rounded-2xl p-6 md:grid-cols-2">
      <div className="flex flex-col gap-4">
        <div>
          <h2 className="font-display text-3xl tracking-wide text-festive uppercase">Final Jeopardy</h2>
          <p className="text-sm text-muted">
            Players see the category first, place their wagers, then the clue is revealed.
          </p>
        </div>
        <FieldLabel label="Category" id="editor-final-category">
          {(id) => (
            <TextInput
              id={id}
              value={final.category}
              placeholder="Shown before wagers"
              onChange={(e) => onChange({ category: e.target.value })}
              className="font-display text-lg tracking-wide uppercase"
            />
          )}
        </FieldLabel>
        <FieldLabel label="Clue">
          {(id) => (
            <TextArea
              id={id}
              rows={4}
              value={final.prompt}
              placeholder="Revealed after everyone wagers"
              onChange={(e) => onChange({ prompt: e.target.value })}
            />
          )}
        </FieldLabel>
        <FieldLabel label="Answer">
          {(id) => (
            <TextInput
              id={id}
              value={final.answer}
              placeholder="What is…?"
              onChange={(e) => onChange({ answer: e.target.value })}
            />
          )}
        </FieldLabel>
      </div>
      <MediaField media={final.media} onChange={(media) => onChange({ media })} />
    </section>
  );
}
