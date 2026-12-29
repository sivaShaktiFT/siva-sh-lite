import { html } from "./html";

export function loading(message: string, screen?: { dark: boolean }) {
  const classes = screen
    ? screen.dark
      ? "loading screen dark"
      : "loading screen"
    : "loading";
  return html`<div class="${classes}" role="status" aria-busy="true">
    <picture aria-hidden="true">
      <source
        media="(prefers-reduced-motion: reduce)"
        srcset="/sivagpt-emblem.svg?motion=reduce#still"
      />
      <img src="/sivagpt-emblem.svg" width="208" height="208" alt="" />
    </picture>
    <span ${screen && html`class="sr-only"`}>${message}</span>
  </div>`;
}
