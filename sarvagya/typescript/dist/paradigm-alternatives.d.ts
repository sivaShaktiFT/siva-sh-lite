import type { ParadigmCell, ParadigmSeries } from "./protocol.js";
export type ParadigmAlternative = {
    kind: "imperative_tat";
    from: string;
    form: string;
    source: string;
} | {
    kind: "voiced_pause";
    from: string;
    form: string;
    source: string;
    voiced_rules: string[];
    voiceless_rules: string[];
};
export interface AlternativeCell extends ParadigmCell {
    alternatives: ParadigmAlternative[];
}
export interface ParadigmAlternatives {
    lemma: string;
    series: "masculine" | "neuter" | "imperative";
    cells: AlternativeCell[];
}
export declare function voicedPause(from: string): ParadigmAlternative;
export declare function paradigmAlternatives(lemma: string, series: ParadigmSeries): ParadigmAlternatives | undefined;
