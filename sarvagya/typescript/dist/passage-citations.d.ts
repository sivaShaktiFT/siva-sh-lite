import type { CitationWord } from "./citation-words.js";
import type { GrammaticalWord } from "./grammatical-words.js";
import type { AnalysisPath, Junction, Span } from "./protocol.js";
export interface PassageWindow {
    text: string;
    span: Span;
}
export interface PassageReading {
    text: string;
    path: AnalysisPath;
    truncated: boolean;
}
export interface PassageCitations {
    words: CitationWord[];
    junctions: Junction[];
    seams: Span[];
    truncated: boolean;
}
export interface GrammaticalPassage {
    words: GrammaticalWord[];
    junctions: Junction[];
    seams: Span[];
    marks: Span[];
    truncated: boolean;
}
export declare function passageWindows(text: string): PassageWindow[] | undefined;
export declare function grammaticalWindows(text: string, budget: number): PassageWindow[] | undefined;
export declare function passageCitations(text: string, readings: readonly PassageReading[]): PassageCitations | undefined;
export declare function grammaticalPassage(text: string, budget: number, readings: readonly PassageReading[]): GrammaticalPassage | undefined;
