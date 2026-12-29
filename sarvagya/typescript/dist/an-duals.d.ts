import type { Entry } from "./protocol.js";
export interface AnDualProposal {
    entry: Entry;
    nominative: string;
    accusative: string;
}
export declare function anDualProposals(entries: readonly Entry[]): AnDualProposal[];
