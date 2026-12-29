import type { AnalysisPath, Span } from "./protocol.js";
export interface WholeNominalWitness {
    position: number;
    part: number;
    candidate: number;
    form: string;
    lemma: string;
    case: string;
    gender: "m" | "f" | "n" | null;
}
export interface WholeNominalJoin {
    word: number;
    part: number;
    span: Span;
    form: string;
    lemma: string;
    candidates: number[];
    contexts: number;
    divided: number;
    witnesses: WholeNominalWitness[];
    rule: string;
}
export interface WholeNominalReading {
    forms: (string | null)[];
    joins: WholeNominalJoin[];
}
export declare class WholeNominals {
    #private;
    private constructor();
    static create(counts: readonly (readonly [readonly string[], number, number])[]): WholeNominals | undefined;
    observe(position: number, text: string, path: AnalysisPath): number | undefined;
    read(position: number, text: string, path: AnalysisPath): WholeNominalReading | undefined;
}
