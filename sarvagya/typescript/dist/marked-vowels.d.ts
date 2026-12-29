import type { AnalysisPath, Span } from "./protocol.js";
export interface VowelMark {
    id: string;
    lemma: string;
    span: readonly [number, number];
}
export interface MarkedDivision {
    index: number;
    part: number;
    span: Span;
    junction: number;
    whole: number;
    stem: number;
    head: number;
    mark: string;
    left_count: number;
    right_count: number;
    head_count: number;
}
type CountRows = readonly (readonly [string, number])[];
export declare class MarkedVowels {
    #private;
    private constructor();
    static create(marks: readonly VowelMark[], forms: CountRows, lemmas: CountRows): MarkedVowels | undefined;
    choose(text: string, paths: readonly AnalysisPath[]): MarkedDivision | undefined;
}
export {};
