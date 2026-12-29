import type { Entry } from "./protocol.js";
export interface PresentFeminineProposal {
    entry: Entry;
    witnesses: [weak: string, corroborating: string];
}
export declare function presentFeminineProposals(entries: readonly Entry[]): PresentFeminineProposal[];
