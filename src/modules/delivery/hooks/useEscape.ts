import { useEffect } from "react";

/**
 * Runs `onEscape` when Esc is pressed. Use with closeOnEsc={false} on CustomModal, whose own
 * Esc doesn't see later changes to the form. Turn it off while another modal is on top.
 */
export const useEscape = (enabled: boolean, onEscape: () => void) => {
  // No dependency list: always listens with the latest form state
  useEffect(() => {
    if (!enabled) return;
    const handle = (e: KeyboardEvent) => e.key === "Escape" && onEscape();
    document.addEventListener("keydown", handle);
    return () => document.removeEventListener("keydown", handle);
  });
};
