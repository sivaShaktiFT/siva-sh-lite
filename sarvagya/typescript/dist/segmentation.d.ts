import type { Compound, ConsonantSpelling, Entry, Junction, NasalSpelling, PauseR, PauseStop, ResultByOperation, Rule, SegmentPart, Split, Word } from "./protocol.js";
export interface TrieNode {
    next: Map<string, TrieNode>;
    form?: string;
}
export declare class Lexicon {
    #private;
    readonly entries: readonly Entry[];
    readonly forms: Map<string, Entry[]>;
    constructor(editionEntries: readonly Entry[], extraEntries: readonly Entry[], compounds: readonly Compound[], trie?: TrieNode);
    analyses(form: string): Entry[];
    overlayById(id: string): Entry | undefined;
    trie(): TrieNode;
}
export declare function splits(text: string, forms: ReadonlyMap<string, Entry[]>, rules: readonly Rule[], adjacent: boolean): Generator<Split>;
type SegmentationPart = SegmentPart & {
    nasal_spelling?: NasalSpelling;
    consonant_spelling?: ConsonantSpelling;
    pause_r?: PauseR;
    pause_stop?: PauseStop;
};
export interface WordPath {
    unresolved?: boolean;
    parts: SegmentationPart[];
    junctions?: (Omit<Junction, "after"> & {
        shared?: boolean;
    })[];
    dfsOrder?: readonly number[];
    countedAa?: boolean;
}
export type Segmentation = Omit<ResultByOperation["segment"], "paths"> & {
    paths: {
        parts: SegmentationPart[];
        junctions: Junction[];
    }[];
    parallelMemberEvidence?: ParallelMemberEvidence[];
    linkedMemberWitness?: {
        word: Word;
        path: Segmentation["paths"][number];
    };
};
export interface ParallelMemberEvidence {
    links: number;
    openings: ReadonlyMap<number, number>;
}
export declare function segment(words: Word[], lexicon: Lexicon, rules: readonly Rule[], limit: number): Segmentation;
export declare function combineWordPaths(words: Word[], pathsFor: (word: Word) => Generator<WordPath>, limit: number): Segmentation;
export type LocalPathWinners = (word: Word, histories: readonly WordPath[]) => readonly number[] | undefined;
export type LocalPathConstraint = {
    word: number;
    accepts: (history: WordPath) => boolean;
};
export {};
