import type { GapReading } from "./attested-gaps.js";
import type { AnalysisPath, Junction, Span } from "./protocol.js";
export interface PrefixWord {
    first: number;
    span: Span;
    form: string;
    hosts: string[];
    internal: Junction | null;
}
export interface PrefixProjection {
    prefixes: PrefixWord[];
    forms: (string | null)[];
    junctions: Junction[];
}
export interface PrefixedReading extends PrefixProjection {
    gaps: GapReading;
}
export declare function prefixWords(text: string, path: AnalysisPath): PrefixWord[];
export declare function prefixedGaps(text: string, prior: AnalysisPath, donor: AnalysisPath): PrefixedReading | undefined;
export declare function projectPrefixes(text: string, path: AnalysisPath, separate: readonly string[]): PrefixProjection | undefined;
