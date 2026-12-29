import type { AnalysisPath } from "./protocol.js";
export interface HiatusSuggestion {
    path: number;
    part: number;
    original_count: number;
    suggested_count: number;
}
export declare class HiatusEvidence {
    #private;
    constructor(rows: readonly (readonly [string, string, string, number])[]);
    suggest(text: string, paths: readonly AnalysisPath[]): HiatusSuggestion | undefined;
}
