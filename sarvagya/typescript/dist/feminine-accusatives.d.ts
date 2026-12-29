import type { Entry } from "./protocol.js";
export interface FeminineAccusativeProposal {
    entry: Entry;
    witnesses: [string, string];
    stem: string;
    rule: "6.1.107";
}
export declare function feminineAccusativeProposals(entries: readonly Entry[]): FeminineAccusativeProposal[];
