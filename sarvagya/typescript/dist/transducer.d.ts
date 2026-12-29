import type { ScopedVowelHistories } from "./vowel-chains.js";
import type { ScopedWordSite } from "./prohibitive-verbs.js";
import type { AnalyzedCandidate, Change, Entry, InfinitiveSource, Request, Rule, Word } from "./protocol.js";
import type { Lexicon, LocalPathConstraint, LocalPathWinners, Segmentation, TrieNode, WordPath } from "./segmentation.js";
export interface AnalysisChange extends Change {
    terminals?: ReadonlySet<string>;
    stopRole?: "member" | "initial" | "head" | "nominal" | undefined;
    requiredLemmas?: ReadonlyMap<string, string> | undefined;
    requiredTags?: ReadonlyMap<string, readonly string[]> | undefined;
    dentalMember?: "palatal" | "aspirated";
    goCompound?: true;
}
export declare function isUnmarkedElision(rule: string): boolean;
export declare function isHiatusRecovery(rule: string): boolean;
export declare function isFinalRRecovery(rule: string): boolean;
export declare function isNumeralRStem({ id, form, lemma, tag }: Entry): boolean;
export declare function finalRContact(ending: string, onset: string | undefined): {
    next: string;
    rule: string;
    previous?: string;
} | undefined;
export declare function numeralRContact(prefix: string, onset: string | undefined): {
    next: string;
    rule: string;
    previous?: string;
} | undefined;
export declare function neuterRCell({ form, lemma, tag }: Entry, spelling: string): "nom" | "acc" | undefined;
export declare function supportedNeuterR(form: string, entries: readonly Entry[]): boolean;
export declare function isShortVowelRecovery(rule: string): boolean;
export declare const lexicalR = 1;
export declare const pauseRKind = 2;
export declare const ordinaryFinalRKind = 4;
export declare const allFinalRKinds: number;
export declare function finalRKind({ id, form, lemma, tag }: Entry, bundled: boolean): number;
type SuppliedPreverbFeatures = (entry: Entry) => AnalyzedCandidate["features"] | undefined;
type PrintedContactOptions = Pick<Request<"analyze">, "recover_printed_contacts" | "recover_participle_nasals" | "recover_nt_before_s" | "allow_printed_verb_elision" | "allow_printed_verb_iti" | "recover_numeral_r" | "recover_neuter_r" | "recover_joined_sa" | "allow_detached_aa" | "allow_passive_heads"> & {
    scopedWordSite?: ScopedWordSite;
    indexedNeuterR?: (form: string, role: NeuterRRole) => boolean;
};
type NeuterRRole = "stem" | "whole";
type ReadingLexicon = Pick<Lexicon, "trie" | "analyses" | "overlayById"> & {
    entries: {
        some: (test: (entry: Entry) => boolean) => boolean;
    };
};
interface Selection {
    form: string;
    includeInitialMembers: boolean;
    kinds: number;
    allowNumeral: boolean;
    allowShortAddress: boolean;
    allowPrintedInflection: boolean;
    allowPrintedParticiple?: boolean;
    allowPrintedVerbIti?: boolean;
    ntBeforeS?: true;
    neuterR?: NeuterRRole;
    vowelWitness?: string;
    pauseStop?: {
        received: string;
        afterStem: boolean;
    };
    dentalMember?: "palatal" | "aspirated";
    goRole?: "left" | "right";
    atEnd?: boolean;
}
type SelectionKinds = (form: string, allowNumeral: boolean, allowShortAddress: boolean, allowPrintedInflection: boolean, vowelWitness?: string, allowPrintedParticiple?: boolean, allowPrintedVerbIti?: boolean) => number;
type SelectionStem = (form: string, kinds: number, initial: boolean, memberFinal: boolean) => boolean;
type SelectionPauseStop = (form: string, received: string, afterStem: boolean) => boolean;
type SelectionDentalMember = (form: string, role: NonNullable<AnalysisChange["dentalMember"]>) => boolean;
type SelectionGoMember = (form: string, role: "left" | "right", atEnd: boolean) => boolean;
interface ProhibitiveReadings {
    forms: ReadonlySet<string>;
    injunctiveIds: ReadonlySet<string>;
}
export declare const suppliedPreverbPrefixes: ReadonlySet<string>;
export declare const suppliedPreverbConsonants = "kg\u1E45cj\u00F1\u1E6D\u1E0D\u1E47tdnpbmyrlv\u015B\u1E63sh";
export declare function imperfectPreverbContact(prefix: string, hostForm: string): {
    form: string;
    rule: string;
} | undefined;
export declare function isPredictedPreverbTag(tag: string): boolean;
export declare function prefixStem({ tag }: Pick<Entry, "tag">): boolean;
export declare function initialOnlyStem(entry: Pick<Entry, "tag">): boolean;
export declare function participialStem(tag: string): {
    tense?: string;
    voice?: string;
} | undefined;
export declare function strictStem(entry: Pick<Entry, "tag">): boolean;
export declare function broadNominalTag(tag: string): RegExpExecArray | null;
export declare function partialNominalTag(tag: string): RegExpExecArray | null;
export declare const projectedFeminine: {
    nom: string[];
    acc: string[];
    ins: string[];
    dat: string[];
    abl: string[];
    gen: string[];
    loc: string[];
};
export declare const projectedSuffixes: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>>;
export declare function gerundiveCell({ form, lemma, tag }: Entry): {
    stem: string;
    case: string;
    number: string;
    gender: string;
} | undefined;
export declare function gerundiveStem(entry: Entry): string | undefined;
export declare function projectedNasal(base: string): "n" | "ṇ";
export declare function thematicNasalForm(lemma: string, grammaticalCase: "gen" | "ins"): string | undefined;
export declare function projectedNominal({ form, lemma, tag }: Entry): {
    stem: string;
    case: string;
    number: string;
    gender?: string;
} | undefined;
export declare function projectedParticiple({ form, lemma, tag }: Entry): {
    stem: string;
    tense?: string;
    voice?: string;
    case: string;
    number: string;
    gender: string;
} | undefined;
export declare const projectedFiniteEndings: Readonly<Record<string, readonly (readonly (string | null)[])[]>>;
type ProjectedFinite = {
    stem: string;
    mood: string;
    tense: string;
    person: string;
    number: string;
    formation?: "periphrastic";
    auxiliary?: "as" | "kṛ" | "bhū";
    auxiliary_form?: string;
    auxiliary_rule?: "3.1.40";
    contact_rule?: "8.3.23" | "8.3.23+8.4.58";
};
export declare function periphrasticAuxiliary(form: string, person: string, number: string): "as" | "kṛ" | "bhū" | undefined;
export declare function projectedAyInfinitive({ form, lemma, tag }: Entry): string | undefined;
export declare function projectInfinitiveSource({ id, form, lemma, tag }: Entry, findHost: (id: string) => Entry | undefined): InfinitiveSource | undefined;
export declare function projectedFinite(entry: Entry): ProjectedFinite | undefined;
export declare function onlyProjectedFinite(entries: readonly Entry[]): boolean;
export declare function hasExactCompoundStem(form: string, entries: readonly Entry[], allowPrefix?: boolean): boolean;
export declare function partialFiniteTag(tag: string): RegExpExecArray | null;
export declare function recordedFiniteTag(tag: string): AnalyzedCandidate["features"] | undefined;
export declare function printedPronounTag(tag: string): RegExpExecArray | undefined;
export declare function printedInflectionTag(tag: string): string | undefined;
export declare function printedFiniteTag(tag: string): RegExpExecArray | null;
export declare function printedVerbElisionForm(left: string, right: string, horizontalGap: boolean): string | undefined;
export declare function printedVerbElisionReading(entry: Entry, form: string): boolean;
export declare function compoundFinalTag(tag: string): RegExpExecArray | null;
export declare function abstractFinal({ form, lemma, tag }: Entry): {
    case: string;
    number: string;
    gender: "n" | "f";
} | undefined;
export declare function simileFinal({ form, lemma, tag }: Entry): boolean;
export declare function compoundAdverbAm({ form, lemma, tag }: Entry): boolean;
export declare function addressFinalNumber(tag: string): "sg" | "du" | "pl" | undefined;
export declare function addressMember(entry: Entry, bundledIds: ReadonlySet<string> | undefined): boolean;
export declare function vowelAddress(entry: Entry, bundledIds: ReadonlySet<string> | undefined): boolean;
export declare function suppliedAddressImperative(entry: Entry, bundledIds: ReadonlySet<string> | undefined): boolean;
export declare function addressVowelContinuation(rule: string, remainder: string, following: string | undefined, hasImperative: (form: string) => boolean): string | undefined;
export declare function shortAddress(entry: Pick<Entry, "tag">): boolean;
export declare function numeralEdgeCase(tag: string): "nom" | "acc" | undefined;
export declare function allowsNumeralEdge({ form, lemma, tag }: Entry, printedContact: boolean): boolean;
export declare function addressEdgeTag(tag: string): RegExpExecArray | null;
export declare function isNominalMember(entry: Entry, bundledIds: ReadonlySet<string>): boolean;
export declare function bundledPassiveHead({ id, tag, form, lemma }: Entry, bundledIds?: ReadonlySet<string>): boolean;
export declare function goCompoundStem({ tag, form, lemma }: Entry): boolean;
export declare function goCompoundRight(entry: Entry, atEnd: boolean, bundledIds?: ReadonlySet<string>, projectedParticiple?: (entry: Entry) => boolean): boolean;
export declare function palatalDentalStem({ tag, form, lemma }: Entry): boolean;
export declare function aspiratedDentalStem({ tag, form, lemma }: Entry): boolean;
export declare const printedContactParticiple = "printed.participle.present.nom.sg.m";
export declare function ntBeforeSOverlay(entry: Entry, allowPrintedParticiple: boolean): boolean;
export declare function isAttestedVowelTag(tag: string): boolean;
export declare function attestedVowelSpelling({ tag, form, lemma }: Entry): string | undefined;
export declare function isDentalRootCell({ id, form, lemma, tag }: Entry): boolean;
export declare class SplitTransducer {
    #private;
    constructor(rules: readonly Rule[], additions: readonly AnalysisChange[], prohibitives?: ProhibitiveReadings, recoverFinalR?: boolean, pauseStops?: readonly AnalysisChange[], memberExpansions?: readonly AnalysisChange[], recoverDentalPause?: boolean, dentalParticleEntries?: ReadonlySet<Entry>);
    allowsPauseStop(entry: Entry, received: string, afterStem: boolean): boolean;
    hasSharedContact(id: string, surface: string, restore: string, carry: string): boolean;
    segment(text: string, words: Word[], lexicon: Lexicon, budget: number, bundledIds?: ReadonlySet<string>, formWeights?: ReadonlyMap<string, number>, recoverLineVisarga?: boolean, recoverDoubledNasals?: boolean, preferParallelMembers?: boolean, preferCompoundChains?: boolean, suppliedPreverbFeatures?: SuppliedPreverbFeatures, recoverPauseR?: boolean, compoundLink?: (left: Entry[], right: Entry[]) => boolean, recoverLineLongA?: boolean, recoverAddressVowels?: boolean, alignedWinners?: LocalPathWinners, printedContacts?: PrintedContactOptions, allowPrefixedParticiples?: boolean, extendLocalSearch?: boolean, recoverConsonantLength?: boolean, linkedMember?: (word: Word, history: WordPath) => boolean, localTerminal?: (entry: Entry) => boolean, constraint?: LocalPathConstraint, scopedVowels?: ScopedVowelHistories): Segmentation;
    markedElisions(text: string, words: Word[], lexicon: Lexicon, bundledIds: ReadonlySet<string>, suppliedPreverbFeatures: SuppliedPreverbFeatures, recoverLineVisarga: boolean, recoverDoubledNasals: boolean, recoverPauseR: boolean, recoverLineLongA: boolean, recoverAddressVowels: boolean, printedContacts?: PrintedContactOptions, allowPrefixedParticiples?: boolean, recoverConsonantLength?: boolean): ReadonlySet<number>;
    joinedSaEntries(text: string, words: Word[], lexicon: ReadingLexicon, bundledIds: ReadonlySet<string>, suppliedPreverbFeatures: SuppliedPreverbFeatures, recoverLineVisarga: boolean, recoverDoubledNasals: boolean, recoverPauseR: boolean, recoverLineLongA: boolean, recoverAddressVowels: boolean, printedContacts: PrintedContactOptions, allowPrefixedParticiples: boolean, recoverConsonantLength: boolean): Generator<Entry>;
    reachableForms(text: string, words: Word[], root: TrieNode, analyzing?: boolean): Generator<string>;
    selectionForms(text: string, words: Word[], root: TrieNode, kindsOf?: SelectionKinds, analyzing?: boolean, recoverLineVisarga?: boolean, recoverDoubledNasals?: boolean, includeNumerals?: boolean, recoverPauseR?: boolean, stemOf?: SelectionStem, recoverLineLongA?: boolean, includeVowelWitnesses?: boolean, printedContacts?: PrintedContactOptions, pauseStopOf?: SelectionPauseStop, dentalMemberOf?: SelectionDentalMember, recoverConsonantLength?: boolean, goMemberOf?: SelectionGoMember): Generator<Selection>;
    prunedForms(text: string, words: Word[], root: TrieNode, kindsOf?: SelectionKinds, recoverLineVisarga?: boolean, recoverDoubledNasals?: boolean, includeNumerals?: boolean, recoverPauseR?: boolean, stemOf?: SelectionStem, recoverLineLongA?: boolean, printedContacts?: PrintedContactOptions, pauseStopOf?: SelectionPauseStop, dentalMemberOf?: SelectionDentalMember, recoverConsonantLength?: boolean, goMemberOf?: SelectionGoMember): Generator<Selection>;
}
export {};
