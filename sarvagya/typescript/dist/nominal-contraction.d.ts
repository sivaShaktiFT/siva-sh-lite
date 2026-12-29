import type { CompoundStemProposal } from "./compound-stems.js";
import type { AnalysisPath, Entry, Junction, Span } from "./protocol.js";
export interface NominalContraction {
    part: number;
    span: Span;
    forms: [string, string];
    entry: string;
    internal?: Junction;
}
export declare function sameSpan(left: Span, right: Span): boolean;
export declare function sameEntry(left: Entry, right: Entry): boolean;
export declare function nominalContraction(text: string, divided: AnalysisPath, intact: AnalysisPath): NominalContraction | undefined;
export declare function regularCompoundRecovery(text: string, ordinary: AnalysisPath, retry: AnalysisPath, proposals: readonly CompoundStemProposal[]): number | undefined;
