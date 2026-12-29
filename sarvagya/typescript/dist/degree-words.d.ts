import type { CitationWord } from "./citation-words.js";
import type { AnalysisPath, Span } from "./protocol.js";
export interface DegreeDerivation {
    kind: "comparative" | "superlative";
    suffix: "tara" | "tama";
    lemma: string;
    stems: string[];
    cells: string[];
}
export interface DegreeWord {
    form: string | null;
    span: Span;
    parts: CitationWord[];
    degree?: DegreeDerivation;
}
export declare function degreeWords(text: string, path: AnalysisPath): DegreeWord[] | undefined;
