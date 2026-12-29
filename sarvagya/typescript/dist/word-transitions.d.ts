import type { AnalysisPath } from "./protocol.js";
type Ranks = readonly [number, number];
type Sequence = readonly [ranks: Ranks, words: readonly (string | null)[]];
type Product = readonly [numerator: bigint, denominator: bigint];
type PairRow = readonly [string, string, number];
interface CellWord {
    form: string | null;
    codes: string[];
}
interface CellHistory {
    product: Product;
    codes: string[];
}
export interface GrammaticalPreference {
    index: number;
    cells: string[];
    changed: number[];
}
declare const bestCellHistory: unique symbol;
export declare class CellTransitions {
    #private;
    private constructor();
    static create(types: number, cells: readonly (readonly [string, number])[], transitions: readonly PairRow[], emissions: readonly PairRow[]): CellTransitions | undefined;
    [bestCellHistory](words: readonly CellWord[]): CellHistory;
}
export declare class WordTransitions {
    #private;
    private constructor();
    static create(total: number, types: number, words: readonly (readonly [string, number])[], pairs: readonly PairRow[]): WordTransitions | undefined;
    preferredPath(text: string, paths: readonly AnalysisPath[]): number | undefined;
    preferredGrammaticalPath(text: string, paths: readonly AnalysisPath[], cells: CellTransitions): GrammaticalPreference | undefined;
    preferredSequence(paths: readonly Sequence[]): number | undefined;
}
export {};
