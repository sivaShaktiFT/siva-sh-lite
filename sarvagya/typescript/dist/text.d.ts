import type { Sound, TransliterationUnit, Word } from "./protocol.js";
export declare const vowelNuclei: RegExp;
export interface Scalar {
    text: string;
    offset: number;
    byte: number;
}
export declare function scalars(text: string): Scalar[];
export declare function wordsIn(text: string, pauseAtFinalVisarga?: boolean, pauseAtFinalStop?: boolean, pauseAtFinalDental?: boolean): Word[];
export declare function singleLineGap(gap: string): boolean;
declare const column: {
    readonly IAST: "iast";
    readonly SLP1: "slp1";
};
type Encoding = keyof typeof column;
export declare class SoundInventory {
    #private;
    constructor(sounds: readonly Sound[]);
    units(text: string, from: Encoding, to: Encoding): Generator<TransliterationUnit>;
}
export {};
