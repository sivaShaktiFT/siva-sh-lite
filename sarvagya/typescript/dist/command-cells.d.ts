import type { Entry } from "./protocol.js";
export interface CommandCellProposal {
    entry: Entry;
    witnesses: [string, string];
}
export declare function commandCellProposals(entries: readonly Entry[]): CommandCellProposal[];
