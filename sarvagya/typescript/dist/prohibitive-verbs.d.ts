import type { AnalysisPath, Entry, ResultByOperation, Span, Word } from "./protocol.js";
type Result = ResultByOperation["analyze"];
export interface ScopedWordSite {
    span: Span;
    entries: ReadonlySet<string>;
    rule: string | undefined;
}
export declare function prohibitiveFeatures(entry: Entry): Record<string, string> | undefined;
export declare function uncoveredWhole(result: Result): {
    path: AnalysisPath;
    verb: number;
    word: Word;
} | undefined;
export declare function withProhibitiveEntry<T>(entry: Entry, person: "2" | "3", analyze: () => T): T;
export declare function withJussiveEntry<T>(entry: Entry, cell: {
    person: string;
    number: string;
}, analyze: () => T): T;
type WholeWordContact = {
    rule: string;
    span: Span;
};
export type ScopedWordTarget = {
    word: Word;
    following: Word | undefined;
    contact: WholeWordContact | undefined;
    entry: Entry;
};
type JussiveTarget = ScopedWordTarget & {
    particle: Word;
    second: Word | undefined;
    cell: {
        person: string;
        number: string;
    };
};
export declare const dentalVoicingOnsets: string;
export declare function proveJussive(retry: Result, target: JussiveTarget, limit: number): Result | undefined;
export declare function proveScopedWord(path: AnalysisPath, { word, entry, contact, following }: ScopedWordTarget): number | undefined;
export {};
