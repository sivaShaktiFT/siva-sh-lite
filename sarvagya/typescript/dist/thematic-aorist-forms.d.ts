import type { Entry } from "./protocol.js";
export interface ThematicAoristForm {
    person: string;
    number: string;
    ending: string;
    form: string;
    indicative?: Entry;
    jussive?: Entry;
}
export interface ThematicAoristTable {
    lemma: string;
    base: string;
    cells: ThematicAoristForm[];
}
export declare function thematicAoristForms(entries: readonly Entry[]): ThematicAoristTable | undefined;
