import type { AnalysisPath, Span } from "./protocol.js";
export interface LongAChoice {
    index: number;
    part: number;
    span: Span;
    number: "sg" | "pl";
    gender: "m" | "f" | "n";
    witnesses: number[];
    verbs: number[];
    rule: "visarga/ā";
}
export declare class LongAAgreement {
    #private;
    private constructor();
    static create(singulars: readonly string[]): LongAAgreement | undefined;
    choose(text: string, paths: readonly AnalysisPath[]): LongAChoice | undefined;
}
