import type { AnalysisPath } from "./protocol.js";
import type { VowelDivision, VowelWitness } from "./witnessed-vowels.js";
export interface CompoundWitness extends VowelWitness {
    head: string;
}
export interface CompoundDivision extends Omit<VowelDivision, "witness"> {
    witness: CompoundWitness;
    lemma: string;
    candidates: number[];
}
export interface CompoundReading {
    forms: (string | null)[];
    divisions: CompoundDivision[];
}
export declare class WitnessedCompounds {
    #private;
    private constructor();
    static create(rows: readonly CompoundWitness[]): WitnessedCompounds | undefined;
    read(text: string, path: AnalysisPath, protectedForms: readonly string[]): CompoundReading | undefined;
}
