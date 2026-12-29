import { html } from "./html";

const paths = {
  globe:
    "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20",
  calendar:
    "M4 7q0-2 2-2h12q2 0 2 2v12q0 2-2 2H6q-2 0-2-2zM8 3v4m8-4v4M4 11h16M12 15v3",
  stars:
    "M12 2l1 3 3 1-3 1-1 3-1-3-3-1 3-1zM6 12l1 3 3 1-3 1-1 3-1-3-3-1 3-1zM18 12l1 3 3 1-3 1-1 3-1-3-3-1 3-1z",
  heart: "M12 20 4 12a5.5 5.5 0 0 1 8-7.5A5.5 5.5 0 0 1 20 12Z",
  copy: "M9 5H7a2 2 0 0 0-2 2v13h14V7a2 2 0 0 0-2-2h-2M9 3h6v4H9z",
  links: "M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2zm4 0v16m5-10 2 2-2 2",
  tools:
    "M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2zm10 0v16m-5-10-2 2 2 2",
  back: "M10 7 4 13l6 6M4 13h12a4 4 0 1 0 0-8",
  next: "m14 7 6 6-6 6m6-6H8a4 4 0 1 1 0-8",
  list: "M3 5h1m4 0h3m4 0h6M3 12h1m4 0h3m4 0h6M3 19h1m4 0h3m4 0h6",
  book: "M3 4h4v16H3zM8 4h4v16H8zM13 5l4-1 4 15-4 1z",
  up: "m6 15 6-6 6 6",
  right: "m9 6 6 6-6 6",
  open: "M17 7L7 17M8 7h9v9",
  close: "M5 5l14 14M19 5 5 19",
  sort: "M8 20V4m-4 4 4-4 4 4m4-4v16m-4-4 4 4 4-4",
  dark: "M20 15a9 9 0 0 1-11-11A9 9 0 1 0 20 15",
  light:
    "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0",
  refresh: "M20 11a8 8 0 1 0-2 6M20 5v6h-6",
  find: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6",
  // Social icons from Tabler Icons 3.63.0 (MIT, see app/assets/Tabler-LICENSE.txt).
  facebook:
    "M7 10v4h3v7h4v-7h3l1 -4h-4v-2a1 1 0 0 1 1 -1h3v-4h-3a5 5 0 0 0 -5 5v2h-3",
  instagram:
    "M3 7a4 4 0 0 1 4 -4h10a4 4 0 0 1 4 4v10a4 4 0 0 1 -4 4h-10a4 4 0 0 1 -4 -4l0 -10 M8.5 12a3.5 3.5 0 1 0 7 0a3.5 3.5 0 0 0 -7 0 M17 7v.01",
  threads:
    "M19 7.5c-1.333 -3 -3.667 -4.5 -7 -4.5c-5 0 -8 2.5 -8 9s3.5 9 8 9s7 -3 7 -5s-1 -5 -7 -5c-2.5 0 -3 1.25 -3 2.5c0 1.5 1 2.5 2.5 2.5c2.5 0 3.5 -1.5 3.5 -5s-2 -4 -3 -4s-1.833 .333 -2.5 1",
  x: "M4 4l11.733 16h4.267l-11.733 -16l-4.267 0 M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772",
  youtube:
    "M2 8a4 4 0 0 1 4 -4h12a4 4 0 0 1 4 4v8a4 4 0 0 1 -4 4h-12a4 4 0 0 1 -4 -4v-8 M10 9l5 3l-5 3l0 -6",
  github:
    "M9 19c-4.3 1.4 -4.3 -2.5 -6 -3m12 5v-3.5c0 -1 .1 -1.4 -.5 -2c2.8 -.3 5.5 -1.4 5.5 -6a4.6 4.6 0 0 0 -1.3 -3.2a4.2 4.2 0 0 0 -.1 -3.2s-1.1 -.3 -3.5 1.3a12.3 12.3 0 0 0 -6.2 0c-2.4 -1.6 -3.5 -1.3 -3.5 -1.3a4.2 4.2 0 0 0 -.1 3.2a4.6 4.6 0 0 0 -1.3 3.2c0 4.6 2.7 5.7 5.5 6c-.6 .6 -.6 1.2 -.5 2v3.5",
};
export function icon(name: keyof typeof paths, size = 18) {
  return html`<svg
    aria-hidden="true"
    width="${size}"
    height="${size}"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path d="${paths[name]}"></path>
  </svg>`;
}
export function brandArrow(size = 12, tone: "red" | "gray" = "red") {
  return html`<span class="brand-arrow ${tone}" aria-hidden="true"
    >${icon("open", size)}</span
  >`;
}

export function brandCaret(active: boolean) {
  return html`<span class="brand-caret" aria-hidden="true">
    ${active ? html`<span class="dot accent"></span>` : icon("right", 12)}
  </span>`;
}

export function brand() {
  return html`<span class="brand" data-slot="siva-wordmark"
    ><span>siva</span><span class="accent">.</span><i>sh</i></span
  >`;
}
