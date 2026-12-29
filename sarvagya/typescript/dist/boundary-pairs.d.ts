import type { AnalysisPath, Span } from "./protocol.js";
interface EvidenceCounts {
    exact: number;
    contexts: number;
    forms: number;
}
interface PairEvidence extends EvidenceCounts {
    lemma: string | null;
}
export interface BoundaryChoice extends PairEvidence {
    index: number;
    part: number;
    span: Span;
    original: Span;
    selected: Span;
}
export interface NominalDivisionChoice extends EvidenceCounts {
    index: number;
    part: number;
    span: Span;
    boundary: [leftEnd: number, rightStart: number];
    junction: number | null;
    whole: number;
    stem: number;
    head: number;
}
export declare class BoundaryPairs {
    #private;
    private constructor();
    static create(pairs: readonly (readonly [string, string, number])[], compounds: readonly (readonly [readonly string[], number, number])[]): BoundaryPairs | undefined;
    choose(text: string, paths: readonly AnalysisPath[]): BoundaryChoice | undefined;
    chooseDivision(text: string, paths: readonly AnalysisPath[], observed: ReadonlySet<string>): NominalDivisionChoice | undefined;
}
export {};
