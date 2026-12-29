import type { AdverbialDerivation } from "./adverbial-words.js";
import type { CitationWord } from "./citation-words.js";
import type { DegreeDerivation } from "./degree-words.js";
import type { AnalysisPath, Span } from "./protocol.js";
export interface GrammaticalWord {
    form: string | null;
    span: Span;
    parts: CitationWord[];
    degree?: DegreeDerivation;
    adverbial?: AdverbialDerivation;
    members?: [string, string];
}
export declare function grammaticalWords(text: string, path: AnalysisPath): GrammaticalWord[] | undefined;
