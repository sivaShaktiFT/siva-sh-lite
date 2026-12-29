import type { Entry } from "./protocol.js";
export interface AdjectiveDefinition {
    sense: string;
    lemma: string;
    words: readonly string[];
}
export interface DefinitionLink {
    whole: string;
    host: string;
    prefix: "a" | "an";
    evidence: {
        sense: string;
        predicate: string;
    }[];
}
export declare function privativeDefinitionLinks(entries: readonly Entry[], definitions: readonly AdjectiveDefinition[]): DefinitionLink[];
