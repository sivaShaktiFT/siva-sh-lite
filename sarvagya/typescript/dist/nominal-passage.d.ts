import type { AnalysisPath, Span } from "./protocol.js";
export interface NominalJoin {
    word: number;
    part: number;
    span: Span;
    form: string;
    lemma: string;
    candidates: number[];
    contexts: number;
    isolated: number;
    forms: number;
    divided: number;
    witnesses: number[];
    rule: string;
}
export interface NominalReading {
    forms: (string | null)[];
    joins: NominalJoin[];
}
export declare class NominalPassage {
    #private;
    private constructor();
    static create(counts: readonly (readonly [readonly string[], number, number])[]): NominalPassage | undefined;
    observe(position: number, text: string, path: AnalysisPath): number | undefined;
    read(position: number, text: string, path: AnalysisPath): NominalReading | undefined;
}
