import type { Entry, Span } from "./protocol.js";
export interface NominalSpelling {
    form: string;
    lemma: string;
    tag: string;
    model: string;
    witnesses: [string, string];
    span: Span;
}
export declare function nominalSpellings(entries: readonly Entry[]): NominalSpelling[];
