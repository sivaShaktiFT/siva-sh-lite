import type { Entry } from "./protocol.js";
export interface PerfectForm {
    base: string;
    ending: string;
    form: string;
}
export interface PerfectCell {
    person: string;
    number: string;
    forms: PerfectForm[];
}
export interface PerfectTable {
    witness: Entry;
    strong: string;
    weak: string;
    cells: PerfectCell[];
}
export declare function perfectForms(witness: Entry): PerfectTable | undefined;
