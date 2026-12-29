import { Dictionary } from "./dictionary.js";
import type { Envelope } from "./protocol.js";
export interface AttestedForm {
    form: string;
    contexts: number;
    readings: readonly (readonly [lemma: string, tag: string, direct: number, reconstructed: number])[];
}
export declare class AttestedReader {
    #private;
    private constructor();
    static create(forms: readonly AttestedForm[]): AttestedReader | undefined;
    static withShortA(forms: readonly AttestedForm[]): AttestedReader | undefined;
    get dictionary(): Dictionary;
    read(text: string): Envelope;
}
