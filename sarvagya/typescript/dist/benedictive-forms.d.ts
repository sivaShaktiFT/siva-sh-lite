import type { Entry } from "./protocol.js";
export interface BenedictiveForm {
    person: string;
    number: string;
    ending: string;
    form: string;
    passive?: Entry;
    active?: Entry;
}
export interface BenedictiveTable {
    lemma: string;
    base: string;
    basis: "ali" | "passive_analogy";
    source: string;
    active_series?: "present" | "future";
    cells: BenedictiveForm[];
}
export declare function benedictiveForms(lemma: string): BenedictiveTable | undefined;
