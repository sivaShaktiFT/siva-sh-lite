import type { AnalysisPath, AnalyzedPart, Word } from "./protocol.js";
type Counts = ReadonlyMap<string, number>;
export type WordReadings = ReadonlyMap<string, Counts>;
export type AlignedReadings = ReadonlyMap<string, ReadonlyMap<string, Counts>>;
export type CompoundCounts = ReadonlyMap<string, {
    contexts: number;
    forms: number;
}>;
export interface CompoundPartners {
    headsByLeft: Counts;
    leftsByHead: Counts;
}
export declare function indexDivisionCounts(rows: readonly (readonly [readonly string[], number])[]): Counts;
export declare function indexCompoundCounts(rows: readonly (readonly [readonly string[], number, number])[]): {
    counts: CompoundCounts;
    partners: CompoundPartners;
};
export declare function indexWordReadings(rows: readonly (readonly [string, readonly string[], number])[]): WordReadings;
export declare function countedWordPair(whole: string, left: string, right: string, wordReadings: WordReadings | undefined): {
    count: number;
    others: number;
} | undefined;
export declare function dominantWordPair(whole: string, readings: WordReadings): {
    forms: [string, string];
    count: number;
    others: number;
} | undefined;
export declare function countedGuna(whole: string, readings: WordReadings): {
    rule: string;
    offset: number;
    forms: [string, string];
    count: number;
    others: number;
} | undefined;
export declare function indexAlignedReadings(rows: readonly (readonly [string, string, readonly string[], number])[]): AlignedReadings;
type AnalysisPaths = readonly {
    path: AnalysisPath;
}[];
export declare function addPronominalMemberCitations(paths: AnalysisPaths, words: readonly Word[], evidence: WordReadings | undefined): void;
export declare function pairedPronounRuns(paths: AnalysisPaths, words: readonly Word[], evidence: WordReadings | undefined, pairs: ReadonlyMap<string, ReadonlySet<string>>): Generator<{
    pathIndex: number;
    firstPart: number;
    first: AnalyzedPart;
    citation: string;
    exactCitationCount: number;
}>;
export declare function addPronounPairCitations(paths: AnalysisPaths, words: readonly Word[], evidence: WordReadings | undefined, pairs: ReadonlyMap<string, ReadonlySet<string>>): void;
export declare function wordReadingScores(paths: AnalysisPaths, words: readonly Word[], evidence: WordReadings): number[];
export {};
