import type { MetrePattern, Request, ResultByOperation } from "./protocol.js";
import type { SoundInventory } from "./text.js";
export type ScriptMetre = ResultByOperation["metre"];
export declare function metre({ text, final_anceps, patterns }: Request<"metre">, sounds: SoundInventory, vowels: ReadonlySet<string>): ResultByOperation["metre"];
export interface MetreReview {
    id: string;
    source: string;
    quarter: number;
    expected: string;
    observed: string;
    kind: "weight" | "missing" | "extra";
    positions: number[];
}
export declare function reviewQuarters({ lines, unknown, matches }: ResultByOperation["metre"], patterns: readonly MetrePattern[]): MetreReview[];
