import type { CountedSharedHistory } from "./counted-guna.js";
import type { AnalysisPath, Entry, Span, Word } from "./protocol.js";
import type { WordReadings } from "./word-readings.js";
type VowelContact = {
    rule: string;
    output: string;
    initial: string;
};
type RecordedContact = VowelContact & {
    span: Span;
};
type ExactLookup = (form: string) => readonly Entry[];
export interface VowelChainHistory {
    word: Span;
    forms: [string, string, string];
    contacts: [RecordedContact, RecordedContact];
    spans: [Span, Span, Span];
    analyses: [Entry[], Entry[], Entry[]];
}
export interface ScopedVowelHistories {
    guna?: ReadonlyMap<number, CountedSharedHistory>;
    aa?: ReadonlyMap<number, CountedSharedHistory>;
    observeAaAdmission?: (admitted: boolean) => void;
    reserveAa?: number;
    shortLeft?: {
        word: number;
        history: CountedSharedHistory;
    };
    chains?: ReadonlyMap<number, VowelChainHistory>;
}
export declare function vowelChainHistory(word: Word, readings: WordReadings, supplied: ExactLookup, bundled: ExactLookup, licensed: (contact: VowelContact) => boolean): VowelChainHistory | undefined;
export declare function matchesVowelChain(path: AnalysisPath, history: VowelChainHistory): boolean;
export {};
