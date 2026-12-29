import type { Entry } from "./protocol.js";
export interface CompoundStemProposal {
    entry: Entry;
    rule: "2.4.71";
    witnesses: string[];
}
export declare function compoundStemProposals(entries: readonly Entry[]): CompoundStemProposal[];
export declare function regularCompoundStemProposals(entries: readonly Entry[]): CompoundStemProposal[];
