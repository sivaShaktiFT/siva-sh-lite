import type { Entry, Envelope, Request, ResultByOperation } from "./protocol.js";
import { Lexicon } from "./segmentation.js";
export declare class Dictionary {
    #private;
    constructor(entries: readonly Entry[], memberPairs?: readonly (readonly [string, string])[], formCounts?: readonly (readonly [string, number])[], contactCounts?: readonly (readonly [string, string, number])[], contactScope?: "boundary" | "word", compoundHeads?: readonly (readonly [string, string, string])[], pruneIndex?: boolean, wordReadings?: readonly (readonly [string, readonly string[], number])[], alignedReadings?: readonly (readonly [string, string, readonly string[], number])[], compoundLemmas?: readonly (readonly [string, string])[], supplementaryReadings?: readonly (readonly [string, string, readonly string[], number])[], nameLemmas?: readonly string[], privativeLinks?: readonly (readonly [string, string])[], divisionCounts?: readonly (readonly [readonly string[], number])[], privativeHosts?: readonly Entry[], compoundCounts?: readonly (readonly [readonly string[], number, number])[]);
    lookup(form: string): Entry[];
    byLemma(lemma: string): Entry[];
    executeJson(raw: string): Envelope;
    executeCorpusJson(raw: string): Envelope;
    forPassage(text: string): Entry[];
}
export declare function dictionaryPage({ by, prefix, source, offset, limit }: Request<"dictionary">, lexicon: Pick<Lexicon, "entries">): ResultByOperation["dictionary"];
