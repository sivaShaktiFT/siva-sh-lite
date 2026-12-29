import type { Entry } from "./protocol.js";
export interface PeriphrasticForm {
    lemma: string;
    person: string;
    number: string;
    host: string;
    form: string;
    copula?: Entry;
    rule?: "6.1.101";
}
export interface PeriphrasticTable {
    infinitive: Entry;
    agent: Entry;
    cells: PeriphrasticForm[];
}
export declare function periphrasticForms(entries: readonly Entry[]): PeriphrasticTable | undefined;
