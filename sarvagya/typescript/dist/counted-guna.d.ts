import type { Entry, Rule, Span, Word } from "./protocol.js";
import type { WordReadings } from "./word-readings.js";
export interface CountedSharedHistory {
    forms: [string, string];
    span: Span;
    rule: string;
    vowel: string;
    analyses: [Entry[], Entry[]];
}
type ExactLookup = (form: string) => readonly Entry[];
export declare function countedGunaHistory(word: Word, readings: WordReadings, supplied: ExactLookup, bundled: ExactLookup, rules: readonly Rule[]): CountedSharedHistory | undefined;
export declare const isCountedAaNominal: (tag: string) => boolean;
export declare function countedAaPair(word: Word, readings: WordReadings): {
    forms: [string, string];
    span: Span;
    rule: string;
    final: string;
    initial: string;
} | undefined;
export declare function countedAaHistory(word: Word, readings: WordReadings, supplied: ExactLookup, bundled: ExactLookup, rules: readonly Rule[]): CountedSharedHistory | undefined;
export {};
