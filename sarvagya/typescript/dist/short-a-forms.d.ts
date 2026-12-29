import type { ParadigmAlternative } from "./paradigm-alternatives.js";
import type { Entry } from "./protocol.js";
export interface ShortACell {
    slot: string;
    number: string;
    suffix: string;
    ending: string;
    form: string;
    alternatives: ParadigmAlternative[];
}
interface ShortAGrid {
    base: string;
    gender: "m" | "n";
    retroflex: boolean;
    cells: ShortACell[];
}
export interface RegularShortA extends ShortAGrid {
    lemma: string;
}
export interface ShortATable extends ShortAGrid {
    witness: Entry;
}
export declare function shortAForms(witness: Entry): ShortATable | undefined;
export declare function regularShortA(lemma: string, gender: string): RegularShortA | undefined;
export {};
