import type { CitationWord } from "./citation-words.js";
import type { AnalysisPath, Span } from "./protocol.js";
export type AdverbialBasis = "neuter" | "lexical";
export interface AdverbialDerivation {
    initial: string;
    initial_ids: string[];
    host_ids: string[];
    basis: AdverbialBasis;
    rules: string[];
    direct: number;
    reconstructed: number;
    source: string;
}
export interface AdverbialWord {
    form: string | null;
    span: Span;
    parts: CitationWord[];
    adverbial?: AdverbialDerivation;
}
export declare function adverbialWords(text: string, path: AnalysisPath): AdverbialWord[] | undefined;
