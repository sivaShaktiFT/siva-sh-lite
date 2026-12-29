export type { Join, Split, Junction } from "../../protocol.js";
export { BoundaryPairs, CellTransitions, WordTransitions, padaccheda, citationWords, privativeDivisions } from "../../index.js";
export { MarkedVowels } from "../../marked-vowels.js";
export type { MarkedDivision, VowelMark } from "../../marked-vowels.js";
export declare const sandhiJoin: import("../operation.js").Capability<"sandhi_join">;
export declare const sandhiSplit: import("../operation.js").Capability<"sandhi_split">;
export declare const segment: import("../operation.js").Capability<"segment">;
