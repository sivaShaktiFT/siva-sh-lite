import type { AnalysisPath, Span } from "./protocol.js";
export interface VowelWitness {
    left: string;
    right: string;
    direct: number;
    reconstructed: number;
    intact: number;
}
export interface VowelDivision {
    word: number;
    part: number;
    start: number;
    spans: [Span, Span];
    rule: string;
    span: Span;
    exit: string;
    witness: VowelWitness;
}
export interface VowelReading {
    forms: (string | null)[];
    divisions: VowelDivision[];
}
export declare class WitnessedVowels {
    #private;
    private constructor();
    static create(rows: readonly VowelWitness[]): WitnessedVowels | undefined;
    read(text: string, path: AnalysisPath): VowelReading | undefined;
}
