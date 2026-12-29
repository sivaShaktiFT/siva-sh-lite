import type { Page, ReaderPage } from "../model";

/** The optional browser optimization covers only a stable outline. All verse fields are sent every time. */
type TurnPage = Omit<ReaderPage, "chapters" | "siblings"> & {
  reuseOutline: true;
};
export type Delivery = Page | TurnPage;
export function outlineKey(page: Delivery) {
  if (page.view !== "reader") return;
  const unit = page.trail.at(-1);
  const parent = page.trail.at(-2);
  if (!parent || !unit || !["chapter", "section"].includes(unit.kind)) return;
  const { scope, mode, revision } = page.source;
  return encodeURIComponent(
    JSON.stringify([scope, mode, revision, parent.id, unit.kind]),
  );
}
export function delivery(page: Page, prior: string | null): Delivery {
  if (!prior || page.view !== "reader" || outlineKey(page) !== prior)
    return page;
  const { siblings, chapters, ...turn } = page;
  return { ...turn, reuseOutline: true };
}
export function receive(message: Delivery, previous: Page): Page {
  if (!("reuseOutline" in message)) return message;
  const key = outlineKey(previous);
  if (previous.view !== "reader" || !key || key !== outlineKey(message))
    throw Error("Stale reading outline");
  const { reuseOutline, ...turn } = message;
  return { ...turn, siblings: previous.siblings, chapters: previous.chapters };
}
