export declare const verseLimits: Readonly<{
    readonly depth: 3;
    readonly states: 32;
    readonly forms: 16;
    readonly candidates: 6;
    readonly pieces: 64;
    readonly queries: 36;
    readonly definitions: 20;
    readonly entries: 24;
}>;
export type VerseEvidence = [form: string, lemma: string, tag: string];
export declare function validVerseForm(value: unknown): value is string;
export declare function validProbe(value: unknown): value is string;
export declare function validEvidence(value: unknown): value is VerseEvidence[];
export type LexicalHit = {
    lemma: string;
    tag: string;
};
export declare function planLookups(forms: readonly string[], suggestions: readonly (readonly string[])[]): {
    probes: Set<string>;
    proposals: Map<string, string[]>;
    limited: boolean;
};
export declare function formEvidence(term: string, rows: readonly LexicalHit[]): VerseEvidence[];
export declare function evidenceFor(terms: readonly string[], analyses: ReadonlyMap<string, readonly LexicalHit[]>, headword: (term: string) => Promise<boolean>): Promise<VerseEvidence[]>;
export declare function dictionaryEntries(evidence: VerseEvidence[]): {
    id: string;
    form: string;
    lemma: string;
    tag: string;
    gloss: string;
    source: string;
}[];
export declare function restoredDivisions<T extends {
    form: string;
    printed: string;
    readings: readonly unknown[];
}>(printed: string, evidence: VerseEvidence[], paths: readonly T[][]): T[][];
