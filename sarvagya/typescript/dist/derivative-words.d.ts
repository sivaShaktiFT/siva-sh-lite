import type { CitationWord } from "./citation-words.js";
import type { AnalysisPath, Span } from "./protocol.js";
export interface AbstractDerivation {
    suffix: "tva" | "tā";
    stems: string[];
    endings: string[];
}
export interface DerivativeWord {
    form: string | null;
    span: Span;
    parts: CitationWord[];
    derivation?: AbstractDerivation;
}
export declare function derivativeWords(path: AnalysisPath): DerivativeWord[] | undefined;
