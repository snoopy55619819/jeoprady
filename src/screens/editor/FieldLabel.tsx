import { useId, type ReactNode } from "react";

export function FieldLabel({
  label,
  aside,
  id,
  children,
}: {
  label: string;
  aside?: ReactNode;
  id?: string;
  children: (id: string) => ReactNode;
}) {
  const generated = useId();
  const fieldId = id ?? generated;
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2 text-xs font-semibold tracking-wide text-muted uppercase">
        <label htmlFor={fieldId}>{label}</label>
        {aside}
      </div>
      {children(fieldId)}
    </div>
  );
}
