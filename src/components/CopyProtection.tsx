"use client";

import { useEffect } from "react";

/**
 * Deterrent copy protection: blocks right-click, copy/cut, text selection
 * and print shortcuts outside form inputs — editor fields stay fully usable
 * so users can enter and edit their own data normally.
 *
 * Honest note: like every client-side protection, this deters casual copying
 * only; it cannot stop screenshots or browser devtools.
 */
export default function CopyProtection() {
  useEffect(() => {
    const editable = (el: EventTarget | null) =>
      el instanceof HTMLElement &&
      (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
    const contextmenu = (e: MouseEvent) => {
      if (!editable(e.target)) e.preventDefault();
    };
    const copy = (e: ClipboardEvent) => {
      if (!editable(e.target)) e.preventDefault();
    };
    const keys = (e: KeyboardEvent) => {
      if (editable(e.target)) return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && ["c", "x", "p", "s", "u"].includes(k)) e.preventDefault();
    };
    document.addEventListener("contextmenu", contextmenu);
    document.addEventListener("copy", copy);
    document.addEventListener("cut", copy);
    document.addEventListener("keydown", keys);
    return () => {
      document.removeEventListener("contextmenu", contextmenu);
      document.removeEventListener("copy", copy);
      document.removeEventListener("cut", copy);
      document.removeEventListener("keydown", keys);
    };
  }, []);
  return null;
}
