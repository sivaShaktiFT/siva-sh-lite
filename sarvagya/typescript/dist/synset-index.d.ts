export type SynsetCategory = "noun" | "verb" | "adjective" | "adverb";
export type SynsetEvidence = "exact" | "nominative";
export interface Synset {
    readonly id: number;
    readonly category: SynsetCategory;
    readonly gloss: string;
    readonly members: readonly string[];
}
export interface SynsetLink {
    readonly lemma: string;
    readonly id: number;
    readonly position: number;
    readonly evidence: SynsetEvidence;
}
export interface SynsetInventory {
    readonly version: 1;
    readonly synsets: readonly Synset[];
    readonly links: readonly SynsetLink[];
}
export interface SynsetHit {
    id: number;
    position: number;
    evidence: SynsetEvidence;
}
export declare class SynsetIndex {
    #private;
    private constructor();
    static create(data: SynsetInventory): SynsetIndex | undefined;
    synset(id: number): Synset | undefined;
    lookup(key: string, category?: SynsetCategory): SynsetHit[] | undefined;
}
