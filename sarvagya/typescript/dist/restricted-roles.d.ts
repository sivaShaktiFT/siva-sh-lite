import type { Entry } from "./protocol.js";
export interface RestrictedRoleProposal {
    entry: Entry;
    witnesses: [first: string, second: string];
}
export declare function restrictedRoleProposals(entries: readonly Entry[], observations: readonly Entry[]): RestrictedRoleProposal[];
