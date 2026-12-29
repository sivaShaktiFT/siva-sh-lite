import type { NameWitness } from "./protocol.js";
export declare function chosenNameWitnesses(rows: readonly NameWitness[]): NameWitness[];
export declare function singularNameForms({ lemma, gender }: NameWitness): IterableIterator<readonly [string, string]>;
export declare class NameIndex {
    #private;
    constructor(rows: readonly NameWitness[]);
    witnesses(text: string): NameWitness[];
}
