import type { AnalysisPath, Junction, Span } from "./protocol.js";
export interface GapFill {
    part: number;
    span: Span;
    donor: number[];
    start: number;
    entries: string[][];
}
export interface GapReading {
    forms: (string | null)[];
    junctions: Junction[];
    fills: GapFill[];
}
export declare function attestedGaps(text: string, prior: AnalysisPath, donor: AnalysisPath): GapReading | undefined;
