import type { AnalysisPath, Span } from "./protocol.js";
export interface VerbalPrivativeRow {
    prefix: "a" | "an";
    stem: string;
    form: string;
    root: string;
    kind: "participle" | "gerundive";
    cell: string;
    article: string;
    exact: number;
    family: number;
    intact: number;
}
export interface VerbalPrivative {
    word: number;
    part: number;
    forms: [prefix: "a" | "an", form: string];
    spans: [prefix: Span, host: Span];
    onset: "literal" | "shared" | "marked";
    rules: string[];
    readings: {
        candidate: number;
        row: VerbalPrivativeRow;
    }[];
}
export declare class VerbalPrivatives {
    #private;
    private constructor();
    static create(rows: readonly VerbalPrivativeRow[]): VerbalPrivatives | undefined;
    select(text: string, path: AnalysisPath): VerbalPrivative[] | undefined;
}
