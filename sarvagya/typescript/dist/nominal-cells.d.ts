import type { Entry } from "./protocol.js";
export interface NominalCellProposal {
    entry: Entry;
    witnesses: [string, string];
}
export declare function nominalCellProposals(entries: readonly Entry[]): NominalCellProposal[];
