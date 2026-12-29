import type { Entry } from "./protocol.js";
export interface PossessiveCellProposal {
    entry: Entry;
    witnesses: [string, string];
    strength: "strong" | "weak";
}
export declare function possessiveCellProposals(entries: readonly Entry[]): PossessiveCellProposal[];
