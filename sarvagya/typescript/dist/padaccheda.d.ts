import type { AnalysisPath, Span } from "./protocol.js";
export interface PadacchedaGroup {
    parts: [start: number, end: number];
    span: Span;
    forms: (string | null)[];
    basis: "terminal" | "unknown" | "privative" | "perfect" | "stop" | "final_r" | "degree" | "adverbial";
    rules: string[];
    internal: number[];
    outgoing: number[];
}
export declare function padaccheda(text: string, path: AnalysisPath): PadacchedaGroup[] | undefined;
