import type { AnalysisPath, Span } from "./protocol.js";
export type CitationSource = "display" | "member_citation" | "nominal_privative" | "nasal_privative" | "unknown";
export interface CitationWord {
    part: number;
    span: Span;
    form: string | null;
    source: CitationSource;
}
export declare function citationWords(path: AnalysisPath): CitationWord[] | undefined;
