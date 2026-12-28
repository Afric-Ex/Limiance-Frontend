import type { KeyboardEvent, MouseEvent } from "react";

export const detailRowProps = (open: () => void) => ({
  tabIndex: 0,
  onClick: (event: MouseEvent<HTMLTableRowElement>) => {
    if (event.target instanceof Element && event.target.closest("button, a, input, select, textarea, [role=button]")) return;
    open();
  },
  onKeyDown: (event: KeyboardEvent<HTMLTableRowElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      open();
    }
  },
});
