import type { Entry } from "./protocol.js";
export interface PresentPluralProposal {
    stem: string;
    finite: string;
    entry: Entry;
}
export declare function presentPluralProposals(entries: readonly Entry[]): PresentPluralProposal[];
