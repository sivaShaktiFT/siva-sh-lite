import type { AnalysisPath, Entry, Span } from "./protocol.js";
export interface DocumentNominal {
    words: [number, number];
    parts: [number, number];
    span: Span;
    first: string;
    head: string;
    form: string;
    lemma: string;
    contexts: number;
    forms: number;
    divided: number;
    candidates: number[];
    entries: Entry[];
}
export declare class DocumentNominals {
    #private;
    private constructor();
    static create(rows: readonly (readonly [readonly string[], number, number])[]): DocumentNominals | undefined;
    observe(text: string, path: AnalysisPath): number | undefined;
    propose(text: string, path: AnalysisPath): DocumentNominal[] | undefined;
    supportedEntries(exceptText?: string): Entry[];
}
export declare function documentNominalChoice(text: string, original: AnalysisPath, paths: readonly AnalysisPath[], entries: readonly Entry[]): number | undefined;
