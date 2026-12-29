import type { Entry } from "./protocol.js";
export interface PrintedParticipleWitness {
    id: string;
    host: string;
    printed: string;
    reconstructed: boolean;
}
export interface PrintedParticipleProposal {
    entry: Entry;
    host: string;
    direct: string[];
    reconstructed: string[];
}
export declare function printedParticipleProposals(entries: readonly Entry[], witnesses: readonly PrintedParticipleWitness[]): PrintedParticipleProposal[];
