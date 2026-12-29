import type { Tool } from "../research/engine";
import { group } from "./controls";
import { html } from "./html";
import { brandArrow } from "./icons";

export function sarvagyaCredit(caption: string) {
  return html`<a
    class="pulse"
    href="https://www.npmjs.com/package/@siva-sh/sarvagya"
    target="_blank"
    rel="noopener noreferrer"
    >${caption} ${brandArrow(8, "gray")}</a
  >`;
}

export const studies = [
  {
    key: "transliteration",
    label: "transliteration",
    description: "read the verse in another script",
    credit: "transliteration",
  },
  {
    key: "metre",
    label: "metre research",
    description: "metre, syllables and rhythm",
    credit: "metre analysis",
  },
  {
    key: "sandhi",
    label: "sandhi research",
    description: "how joined words separate",
    credit: "sandhi analysis",
  },
  {
    key: "grammar",
    label: "grammar research",
    description: "word forms and inflections",
    credit: "grammar analysis",
  },
  {
    key: "dictionary",
    label: "dictionary",
    description: "word meanings and full entries",
    credit: "dictionary",
  },
  {
    key: "sounds",
    label: "sound patterns",
    description: "repeated sounds in the verse",
    credit: "sound patterns",
  },
  {
    key: "nyaya",
    label: "nyaya",
    description: "how words relate to one another",
    credit: "relations",
  },
] as const satisfies readonly {
  key: Tool;
  label: string;
  description: string;
  credit: string;
}[];

export function researchTools() {
  return group(
    "sarvagya",
    html`<section class="study-switches" aria-label="Sarvagya tools">
      ${studies.map(
        ({ key, label, description }) =>
          html` <div>
            <label class="setting"
              >${label}
              <input
                id="study-${key}"
                type="checkbox"
                role="switch"
                data-research="${key}"
                aria-describedby="about-${key}"
                ${key === "metre" && "checked"}
              />
            </label>
            <p id="about-${key}">${description}</p>
          </div>`,
      )}
    </section>`,
  );
}
