import type { PrivativeDivision } from "./privative.js";
import type { AnalysisPath } from "./protocol.js";
export type SelectedPrivativePos = "adjective" | "participle" | "converb";
export interface SelectedPrivative {
    word: number;
    part: number;
    pos: SelectedPrivativePos;
    lemma: string;
    forms: [prefix: string, base: string];
    readings: PrivativeDivision[];
}
export declare function selectPrivativeDivisions(text: string, path: AnalysisPath): SelectedPrivative[] | undefined;
