import type { Entry } from "./protocol.js";
export interface ThematicSingularProposal {
    stem: string;
    accusative: string;
    entry: Entry;
}
export declare const thematicSingularEndings: readonly [readonly ["nom", "aḥ"], readonly ["dat", "āya"], readonly ["abl", "āt"], readonly ["gen", "asya"], readonly ["loc", "e"]];
export declare function thematicSingularProposals(entries: readonly Entry[]): ThematicSingularProposal[];
