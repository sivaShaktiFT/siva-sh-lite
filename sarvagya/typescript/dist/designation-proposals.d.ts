import type { AnalysisPath, Entry, Span } from "./protocol.js";
export interface DesignationFinalN {
    rule: "8.2.7";
    nominative: number;
    accusative: number;
}
export interface DesignationProposal {
    parts: [first: number, head: number];
    span: Span;
    cue: number;
    first: number;
    heads: number[];
    witness: number;
    junction: number | null;
    entries: Entry[];
    final_n?: DesignationFinalN;
}
export declare function designationProposals(text: string, path: AnalysisPath): DesignationProposal[] | undefined;
