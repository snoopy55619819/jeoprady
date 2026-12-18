export const stack: symbol[] = [];

export function openDialogCount(): number {
  return stack.length;
}

export function syncInert() {
  const root = document.getElementById("root");
  if (root) root.inert = stack.length > 0;
}
