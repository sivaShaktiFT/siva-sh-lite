export type Span = [start: number, end: number];
export type InputEncoding = "IAST" | "SLP1" | "IAST_EXTENDED" | "SLP1_EXTENDED" | "DEV" | "BENGALI" | "GUJARATI" | "HK" | "VH" | "ITRANS" | "WX";
export type Encoding = InputEncoding | "IASTREDUCED";
export interface Word {
    index: number;
    text: string;
    span: Span;
}
export interface Sound {
    iast: string;
    slp1: string;
}
export interface Rule {
    id: string;
    left: string;
    right: string;
    output: string;
    source: string;
}
export interface Entry {
    id: string;
    form: string;
    lemma: string;
    tag: string;
    gloss: string;
    source: string;
}
export interface Compound {
    form: string;
    members: string[];
    kind: string;
    referent: string;
    paraphrase: string;
    source: string;
}
export interface Cue {
    tokens: string[];
    relation: string;
    source: string;
}
export interface Trace {
    form: string;
    base: string;
    meaning: string;
    steps: {
        rule: string;
        state: string;
    }[];
    source: string;
}
export interface Edition {
    version: string;
    vowels: string[];
    sounds: Sound[];
    rules: Rule[];
    entries: Entry[];
    compounds: Compound[];
    cues: Cue[];
    traces: Trace[];
}
export interface Selection {
    index: number;
    id: string;
}
export interface Slot {
    lemmas?: readonly string[];
    tags: readonly string[];
    head: number;
    role: string;
}
export interface Frame {
    id: string;
    source: string;
    slots: readonly Slot[];
}
export interface FrameReading {
    frame: string;
    source: string;
    root: number;
    ids: string[];
    relations: {
        head: number;
        dependent: number;
        role: string;
    }[];
    anvaya: number[];
}
export interface Fact {
    subject: string;
    relation: string;
    object: string;
    source: string;
}
export interface Link {
    left: readonly number[];
    right: readonly number[];
    source: string;
}
export type MarkKind = "synonym" | "definition" | "alternate" | "paraphrase" | "syntax" | "constituent" | "negation" | "comparison" | "accent" | "reading";
export interface Mark {
    indices: readonly number[];
    kind: MarkKind;
    value: string;
    source: string;
}
export type DictionaryField = "form" | "lemma" | "gloss";
export type DictionarySortField = DictionaryField | "id" | "tag";
export type SearchField = DictionaryField | "member";
export interface Prediction {
    source: string;
    forms: readonly string[];
    lemmas?: readonly string[];
    tags?: readonly string[];
}
export interface CueRule {
    id: string;
    lemma: string;
    source: string;
}
export interface Signal {
    lemma: string;
    part: number | null;
    source: string;
}
export interface Change {
    id: string;
    surface: string;
    restore: string;
    next: string;
    carry: string;
    shared: boolean;
    spaced?: boolean;
    shortVowel?: boolean;
    wholeWord?: boolean;
    wholePart?: boolean;
    exceptWord?: string[];
    recover?: {
        rule: string;
        vowels: number;
    };
}
export interface Literature {
    glossStops: string[];
    features: Record<string, Record<string, string>>;
    cues: CueRule[];
    changes: Change[];
}
export interface MetrePattern {
    id: string;
    source: string;
    padas: readonly string[];
}
export interface MetreSyllable {
    vowel: string;
    span: Span;
    weight: "L" | "G";
    reason: "long" | "marker" | "cluster" | "short";
}
export interface MetreLine {
    weights: string;
    syllables: MetreSyllable[];
}
export type ParadigmSeries = "masculine" | "feminine" | "neuter" | "present" | "imperfect" | "imperative" | "optative" | "present_middle" | "present_passive" | "compound_final" | "future" | "aorist" | "injunctive" | "adjective_masculine" | "adjective_feminine" | "adjective_neuter" | "numeral_masculine" | "numeral_feminine" | "numeral_neuter" | "personal_first" | "personal_second";
export interface ParadigmReading {
    entry: Entry;
    features: Record<string, string>;
}
export interface ParadigmCell {
    slot: "nom" | "acc" | "ins" | "dat" | "abl" | "gen" | "loc" | "voc" | "3" | "2" | "1";
    number: "sg" | "du" | "pl";
    readings: ParadigmReading[];
}
interface TextRequest {
    text: string;
}
interface ExtraEntries {
    entries?: readonly Entry[];
}
interface InterpretationRequest extends TextRequest, ExtraEntries, Limited {
    context?: string;
    frames?: readonly Frame[];
    predictions?: readonly Prediction[];
    budget?: number;
}
interface Limited {
    limit?: number;
}
export interface RequestFields {
    capabilities: Record<never, never>;
    transliterate: TextRequest & {
        from: InputEncoding;
        to: Encoding;
    };
    dictionary_lookup: TextRequest & ExtraEntries & {
        by?: DictionaryField;
    };
    sandhi_join: {
        left: string;
        right: string;
    };
    sandhi_split: TextRequest & ExtraEntries & Limited;
    segment: TextRequest & ExtraEntries & Limited;
    compound: TextRequest & {
        kind?: string;
    };
    derive: {
        base: string;
        meaning: string;
    };
    parse: TextRequest & ExtraEntries & Limited & {
        require?: readonly Selection[];
    };
    search: TextRequest & ExtraEntries & {
        query: string;
        by?: SearchField;
    };
    discourse: TextRequest;
    vedic_check: TextRequest;
    collate: TextRequest & {
        other: string;
    };
    continue_verse: TextRequest & {
        verses: readonly string[];
        used?: readonly number[];
        fallback?: boolean;
    };
    concordance: TextRequest & ExtraEntries;
    review: TextRequest & ExtraEntries & {
        answers: readonly string[];
    };
    generate: ExtraEntries & Limited & {
        agent: string;
        object: string;
        predicate: string;
    };
    sense: TextRequest & ExtraEntries & {
        index: number;
    };
    alankara: TextRequest;
    scan: TextRequest;
    identify_meter: {
        padas: readonly string[];
    };
    answer: Limited & {
        subject: string;
        relations: readonly string[];
        facts: readonly Fact[];
    };
    align: TextRequest & {
        other: string;
        links: readonly Link[];
    };
    bracket: Limited & {
        members: readonly string[];
    };
    translate: TextRequest & ExtraEntries & {
        order?: readonly number[];
    };
    annotate: TextRequest & {
        marks: readonly Mark[];
    };
    read: TextRequest & ExtraEntries & Limited & {
        require?: readonly Selection[];
    };
    morphosyntax: TextRequest & ExtraEntries & Limited & {
        frames?: readonly Frame[];
        require?: readonly Selection[];
    };
    dictionary: ExtraEntries & Limited & {
        by?: DictionarySortField;
        prefix?: string;
        source?: string;
        offset?: number;
    };
    interpret: InterpretationRequest;
    analyze: InterpretationRequest & {
        cues?: readonly CueRule[];
        unmarked_elision?: boolean;
        extended_contacts?: boolean;
        recover_hiatus?: boolean;
        recover_prohibitive_verbs?: boolean;
        recover_prohibitive_dentals?: boolean;
        recover_jussive_contacts?: boolean;
        recover_optative_singular?: boolean;
        recover_nominal_singulars?: boolean;
        recover_nominal_numbers?: boolean;
        recover_nasal_cases?: boolean;
        protect_nominal_divisions?: boolean;
        retain_nominal_division?: boolean;
        recover_present_verbs?: boolean;
        recover_oblique_duals?: boolean;
        recover_long_feminines?: boolean;
        recover_compound_names?: boolean;
        prefer_compound_names?: boolean;
        recover_feminine_obliques?: boolean;
        name_witnesses?: readonly NameWitness[];
        indeclinable_witnesses?: readonly IndeclinableWitness[];
        require_indeclinable_gap?: boolean;
        recover_present_passives?: boolean;
        recover_future_verbs?: boolean;
        recover_finite_glides?: boolean;
        recover_command_addresses?: boolean;
        recover_member_addresses?: boolean;
        recover_feminine_finals?: boolean;
        recover_context_addresses?: boolean;
        recover_dental_stems?: boolean;
        recover_shared_wholes?: boolean;
        recover_line_visarga?: boolean;
        recover_line_long_a?: boolean;
        recover_address_vowels?: boolean;
        recover_doubled_nasals?: boolean;
        recover_consonant_length?: boolean;
        prefer_literal_nasals?: boolean;
        preserve_stop_nasals?: boolean;
        prefer_vowel_families?: boolean;
        prefer_constituents?: boolean;
        condition_constituents?: boolean;
        prefer_explicit_compounds?: boolean;
        prefer_lexical_names?: boolean;
        protect_lexical_names?: boolean;
        recover_nasal_l?: boolean;
        recover_palatal_finals?: boolean;
        recover_member_finals?: boolean;
        recover_dental_members?: boolean;
        recover_palatal_dentals?: boolean;
        recover_aspirated_dentals?: boolean;
        recover_go_compounds?: boolean;
        prefer_dental_members?: boolean;
        recover_compound_stops?: boolean;
        recover_nominal_stops?: boolean;
        recover_stop_aspirates?: boolean;
        cite_stop_finals?: boolean;
        link_stop_glosses?: boolean;
        use_noun_witnesses?: boolean;
        prefer_parallel_members?: boolean;
        prefer_parallel_limits?: boolean;
        recover_final_r?: boolean;
        recover_numeral_r?: boolean;
        recover_neuter_r?: boolean;
        recover_pause_r?: boolean;
        recover_pause_stops?: boolean;
        read_dental_roots?: boolean;
        read_dental_particles?: boolean;
        recover_short_vowels?: boolean;
        recover_printed_contacts?: boolean;
        allow_printed_verb_elision?: boolean;
        allow_printed_verb_iti?: boolean;
        recover_joined_sa?: boolean;
        allow_detached_aa?: boolean;
        recover_participle_nasals?: boolean;
        recover_nt_before_s?: boolean;
        allow_prefixed_participles?: boolean;
        allow_passive_heads?: boolean;
        display_forms?: boolean;
        show_privative_members?: boolean;
        offer_privative_choices?: boolean;
        prefer_privative_agreement?: boolean;
        prefer_privative_counts?: boolean;
        prefer_parallel_privatives?: boolean;
        prefer_participial_privatives?: boolean;
        recover_marked_privatives?: boolean;
        read_spaced_perfects?: boolean;
        recover_perfect_contacts?: boolean;
        cite_padas?: boolean;
        trace_final_s?: boolean;
        cite_attested_tas?: boolean;
        use_pronominal_members?: boolean;
        cite_pronoun_pairs?: boolean;
        cite_pronoun_heads?: boolean;
        cite_deictic_members?: boolean;
        cite_tad_by_agreement?: boolean;
        prefer_plural_visarga?: boolean;
        prefer_supported_visarga?: boolean;
        prefer_contextual_visarga?: boolean;
        protect_quoted_addresses?: boolean;
        prefer_finite_predicate?: boolean;
        prefer_distant_plural?: boolean;
        prefer_compound_vowels?: boolean;
        prefer_compound_consonants?: boolean;
        prefer_restricted_finals?: boolean;
        prefer_numeral_members?: boolean;
        prefer_productive_nominals?: boolean;
        condition_productive_nominals?: boolean;
        prefer_glide_members?: boolean;
        prefer_genitive_plurals?: boolean;
        weigh_nominal_wholes?: boolean;
        prefer_feminine_singular?: boolean;
        prefer_number_context?: boolean;
        prefer_division_counts?: boolean;
        prefer_compound_counts?: boolean;
        prefer_productive_compounds?: boolean;
        prefer_oblique_glide_loss?: boolean;
        prefer_written_homorganic?: boolean;
        prefer_pronominal_division?: boolean;
        prefer_shared_onset?: boolean;
        prefer_independent_division?: boolean;
        prefer_guna_compounds?: boolean;
        prefer_three_members?: boolean;
        prefer_head_agreement?: boolean;
        prefer_hiatus_case?: boolean;
        prefer_final_members?: boolean;
        prefer_dental_case?: boolean;
        prefer_genitive_visarga?: boolean;
        prefer_feminine_concord?: boolean;
        prefer_guna_addresses?: boolean;
        prefer_case_series?: boolean;
        prefer_eye_members?: boolean;
        prefer_weak_genitives?: boolean;
        prefer_an_duals?: boolean;
        prefer_visarga_concord?: boolean;
        prefer_descriptive_members?: boolean;
        prefer_contextual_wholes?: boolean;
        prefer_nominal_visarga?: boolean;
        prefer_oblique_visarga?: boolean;
        prefer_r_loss?: boolean;
        prefer_personal_stems?: boolean;
        prefer_neighbor_pairs?: boolean;
        prefer_division_neighbors?: boolean;
        prefer_nominal_divisions?: boolean;
        prefer_demonstrative_agreement?: boolean;
        prefer_cardinal_agreement?: boolean;
        prefer_comparative_vat?: boolean;
        prefer_speaker?: boolean;
        prefer_head_cases?: boolean;
        prefer_dental_number?: boolean;
        prefer_relative_plural?: boolean;
        prefer_epithet_members?: boolean;
        prefer_passive_heads?: boolean;
        prefer_feminine_relatives?: boolean;
        prefer_repeated_singulars?: boolean;
        prefer_chained_finals?: boolean;
        prefer_local_singular?: boolean;
        prefer_iva_agreement?: boolean;
        prefer_modifier_plural?: boolean;
        prefer_repeated_members?: boolean;
        prefer_instrumental_vowels?: boolean;
        prefer_linked_members?: boolean;
        propose_nominal_privatives?: boolean;
        propose_nasal_privatives?: boolean;
        guard_compound_quantity?: boolean;
        prefer_embedded_particles?: boolean;
        prefer_vowel_particles?: boolean;
        recover_particle_pairs?: boolean;
        recover_counted_guna?: boolean;
        recover_counted_aa?: boolean;
        reserve_counted_aa?: boolean;
        prefer_short_left?: boolean;
        recover_vowel_chains?: boolean;
        prefer_particle_chains?: boolean;
        prefer_prefixed_members?: boolean;
        prefer_personal_agreement?: boolean;
        prefer_neuter_whole?: boolean;
        prefer_compound_heads?: boolean;
        reserve_attested_paths?: boolean;
        extend_local_search?: boolean;
        reserve_compound_paths?: boolean;
        reserve_aligned_paths?: boolean;
        prefer_vrddhi?: boolean;
        prefer_attested_boundaries?: boolean;
        prefer_single_witness?: boolean;
        condition_single_witness?: boolean;
        prefer_joined_predicate?: boolean;
        prefer_compound_chains?: boolean;
        protect_boundary_readings?: boolean;
        prefer_adjectival_members?: boolean;
    };
    metre: TextRequest & {
        final_anceps?: boolean;
        patterns?: readonly MetrePattern[];
    };
    paradigm: {
        lemma: string;
        series: ParadigmSeries;
    };
}
export type Operation = keyof RequestFields;
export type Request<O extends Operation = Operation> = {
    [K in O]: {
        schema_version: 2;
        op: K;
    } & RequestFields[K];
}[O];
export interface TransliterationUnit {
    input: string;
    output: string;
    span: Span;
    known: boolean;
}
export interface Join {
    text: string;
    rule: string;
    span: Span;
}
export interface Split {
    left: string;
    right: string;
    rule: string;
    span: Span;
}
export interface SegmentPart {
    form: string;
    span: Span;
    analyses: Entry[];
}
export interface Junction {
    before: number;
    after: number;
    span: Span;
    rule: string;
}
export interface InterpretedCandidate {
    entry: Entry;
    evidence: string[];
    predictions: number[];
    syntax: boolean;
}
export interface InterpretedPart {
    form: string;
    span: Span;
    candidates: InterpretedCandidate[];
    status: "uncovered" | "ambiguous" | "preferred";
}
export interface Interpretation {
    parts: InterpretedPart[];
    junctions: Junction[];
    readings: FrameReading[];
    syntax_truncated: boolean;
    predictions: number[];
    rank: [syntax: number, predictions: number, evidence: number, uncoveredParts: number];
}
export interface Privative {
    prefix: string;
    base: string;
    lemma: string;
    span: Span;
    hosts: string[];
    rules: string[];
    elision?: {
        rule: "6.1.109";
        span: Span;
    };
}
export interface PrivativeContext {
    kind: "parallel" | "participial";
    forms: [prefix: string, base: string];
    candidates: number[];
    hosts: string[];
    span: Span;
    rules: string[];
    elision?: NonNullable<Privative["elision"]>;
    divided: number;
    intact: number;
}
export interface Indefinite {
    host: string;
    form: string;
    particle: "cit" | "cana";
    rule: string | null;
}
export interface Preverb {
    host: string;
    form: string;
    prefix: string;
    rule: string | null;
}
export interface InfinitiveSource {
    host: string;
    form: string;
}
export interface FinalS {
    form: string;
    citation_rules: ["8.2.66", "8.3.15"];
    realization?: FinalSRealization;
}
export interface FinalSRealization {
    spans: Span[];
    rules: ["8.2.66", ...string[]];
}
export interface StopGloss {
    id: string;
    form: string;
    gloss: string;
    source: string;
}
export interface AnalyzedCandidate extends InterpretedCandidate {
    features: Record<string, string>;
    signals: Signal[];
    privative?: Privative;
    indefinite?: Indefinite;
    preverb?: Preverb;
    infinitive_source?: InfinitiveSource;
    stop_gloss?: StopGloss;
    noun_witnesses?: string[];
    final_s?: FinalS;
    agreement?: number[];
}
export interface NasalSpelling {
    rule: "8.4.58";
    stored: string;
    index: number;
}
export interface ConsonantSpelling {
    kind: "8.4.46" | "scribal";
    span: Span;
    received: string;
    stored: string;
}
export interface StopCitation {
    form: string;
    rule: "8.4.56";
}
export interface StopNasal {
    form: string;
    span: Span;
    rule: "8.4.58";
}
export interface PauseR {
    rule: "8.3.15";
    span: Span;
}
export interface PauseStop {
    span: Span;
    rules: ["8.2.39"] | ["8.2.39", "8.4.56"];
}
export interface MemberCitation {
    form: string;
    basis: "stem" | "word_readings" | "member_pairs" | "dental" | "attested_tas" | "head_lemma" | "deictic_family" | "excluded_agreement";
}
export interface PrivativeChoice {
    forms: [prefix: string, base: string];
    candidates: number[];
}
export interface NominalPrivative {
    forms: [prefix: "a" | "an", base: string];
    lemma: string;
    span: Span;
    rules: string[];
    hosts: {
        id: string;
        tag: string;
    }[];
}
export interface DentalRealization {
    span: Span;
    rules: string[];
}
export interface AnalyzedPart extends Omit<InterpretedPart, "candidates"> {
    candidates: AnalyzedCandidate[];
    nominal_privative?: NominalPrivative;
    nasal_privative?: NominalPrivative;
    pause_r?: PauseR;
    pause_stop?: PauseStop;
    nasal_spelling?: NasalSpelling;
    consonant_spelling?: ConsonantSpelling;
    stop_citation?: StopCitation;
    stop_nasal?: StopNasal;
    member_citation?: MemberCitation;
    dental_realization?: DentalRealization;
    name_lemma?: string;
    privative_counts?: {
        whole: number;
        divided: number;
    };
    privative_choices?: PrivativeChoice[];
    privative_selection?: {
        choice: 0;
        candidate: number;
        witnesses: number[];
    };
    privative_preference?: {
        choice: 0;
        divided: number;
        intact: number;
    };
    privative_context?: PrivativeContext;
    contextual_form?: string;
    display_form?: string;
}
export interface HomorganicPreference {
    part: number;
    span: Span;
    previous: string;
    selected: string;
    basis: "lemma" | "inflection";
}
export interface PronominalPreference {
    part: number;
    citation: string;
    right: string;
    basis: "inflection" | "stem";
}
export interface SharedOnsetPreference {
    part: number;
    head: string;
    previous_heads: number;
    heads: number;
    initials: number;
}
export interface DivisionPreference {
    span: Span;
    previous: string[];
    selected: string[];
    previous_count: number;
    selected_count: number;
}
export interface IndependentDivision {
    first: DivisionPreference;
    second: DivisionPreference;
}
export interface GunaPreference {
    part: number;
    head: string;
    whole_count: number;
    pair_count: number;
    contexts: number;
    forms: number;
}
export interface ThreeMemberPreference {
    part: number;
    head: string;
    basis: "left" | "right" | "joined";
    contexts: number;
    forms: number;
}
export interface HeadAgreement {
    part: number;
    anchors: [number, number];
    number: "sg" | "du" | "pl";
    gender: "m" | "f" | "n";
    previous_rule: string;
    rule: string;
}
export interface ParallelLimits {
    markers: number[];
    heads: number[];
    rule: "2.1.13";
}
export interface HiatusCase {
    part: number;
    previous_rule: string;
    rule: string;
    left_count: number;
    right_count: number;
}
export interface InstrumentalVowel {
    part: number;
    span: Span;
    witness: string;
    displaced: string;
}
export interface FinalMemberPreference {
    part: number;
    stems: string[];
    head: string;
    pair_count: number;
    contexts: number;
    forms: number;
}
export interface ChainedFinals {
    part: number;
    stems: [string, string];
    head: string;
    pair_count: number;
    preceding: {
        contexts: number;
        forms: number;
    };
    following: {
        contexts: number;
        forms: number;
    };
}
export type LocalSingular = {
    part: number;
    head: number;
    span: Span;
} & ({
    kind: "attested_head";
    direct: number;
    other: number;
} | {
    kind: "personal";
    pronoun: number;
});
export interface DentalCase {
    part: number;
    span: Span;
    basis: "source" | "object" | "agreement";
    witnesses: number[];
    rule: "8.4.45";
}
export interface DentalNumber {
    part: number;
    witness: number;
    modifier?: number;
    span: Span;
    number: "sg" | "pl";
    rule: "8.4.45";
}
export interface RelativePlural {
    part: number;
    span: Span;
    basis: "demonstrative" | "predicate" | "nominals";
    witnesses: number[];
}
export interface EpithetMembers {
    part: number;
    witness: number;
    span: Span;
    basis: "adjacent" | "parallel";
    whole_forms: number;
    pair_forms: number;
}
export interface PassiveHeads {
    part: number;
    span: Span;
    key: [string, string];
    contexts: number;
    forms: number;
}
export interface FeminineRelatives {
    relative: number;
    participle: number;
    noun: number;
    modifier: number;
    spans: [Span, Span];
}
export interface RepeatedSingulars {
    noun: number;
    participle: number;
    repeat: number;
    witness: number;
    spans: [Span, Span];
}
export interface GenitiveSupport {
    genitive: number;
    instrumental: number;
    stems: number;
}
export interface GenitiveVisarga {
    part: number;
    head: number;
    span: Span;
    lemma: string;
    exact: GenitiveSupport;
    family: GenitiveSupport;
}
export interface CaseSeries {
    part: number;
    span: Span;
    kind: "numeral" | "plural" | "feminine" | "instrumental";
    witnesses: number[];
}
export interface EyeMembers {
    first: number;
    head: number;
    witness: number;
    span: Span;
    whole: string;
    lemma: string;
    case: "nom" | "ins" | "gen";
}
export interface WeakGenitive {
    part: number;
    witness: number;
    span: Span;
    lemma: string;
    stem: string;
    strong: string;
    weak: string;
}
export interface AnDual {
    part: number;
    span: Span;
    lemma: string;
    witness: number;
    support: number;
}
export interface VisargaConcord {
    parts: number[];
    spans: Span[];
    kind: "singular_predicate" | "feminine_nominal" | "masculine_nominal" | "plural_predicate";
    witness: number;
}
export interface DescriptiveMembers {
    kind: "singular" | "address";
    part: number;
    span: Span;
    whole: string;
    left: string;
    head: string;
    lemma: string;
    head_lemma: string;
    form_counts: [number, number];
    contexts: [number, number];
    forms: [number, number];
    other_partners: [number, number];
}
export interface ContextualWholes {
    kind: "accusative" | "title";
    part: number;
    span: Span;
    whole: string;
    left: string;
    head: string;
    lemma: string;
    head_lemma: string;
    form_counts: [number, number];
    contexts: [number, number];
    forms: [number, number];
    preceding: string;
    transition: number;
}
export interface NominalVisarga {
    part: number;
    span: Span;
    kind: "demonstrative" | "particle" | "passive" | "agreement" | "dual";
    witness: number;
}
export interface ObliqueVisarga {
    part: number;
    span: Span;
    kind: "coordination" | "agreement" | "address" | "subject";
    witness: number;
}
export interface RLoss {
    part: number;
    span: Span;
    kind: "agreement" | "object" | "genitive" | "plural";
    witness: number;
    plural?: number;
}
export interface PersonalStem {
    part: number;
    span: Span;
    kind: "personal" | "speaker";
    speaker?: number;
}
export interface NeighborPair {
    part: number;
    previous: string;
    previous_count: number;
    selected_count: number;
    left_count: number;
    right_count: number;
}
export interface DivisionNeighbor {
    part: number;
    span: Span;
    previous: string[];
    selected: string[];
    previous_count: number;
    selected_count: number;
    left_count: number;
    right_count: number;
}
export type NominalDivision = {
    part: number;
    span: Span;
    previous: [string];
    selected: [string, string];
    previous_count: number;
    selected_count: number;
    left_count: number;
    right_count: number;
} & ({
    kind: "abstract";
} | {
    kind: "vowel";
    whole_lemma: string;
    head_lemma: string;
    whole_contexts: number;
    pair_contexts: number;
    pair_forms: number;
});
export interface DemonstrativeAgreement {
    part: number;
    span: Span;
    witness: number;
    previous: string;
    selected: string;
    rule: string;
    contact: Span;
    preceding_stems?: string[];
}
export interface CardinalAgreement {
    numeral: number;
    part: number;
    stem: string;
    span: Span;
}
export interface ComparativeVat {
    kind: "repeated" | "predicate";
    part: number;
    witness: number;
    stem: string;
    span: Span;
}
export interface HeadCase {
    kind: "counted" | "speech";
    part: number;
    head: number;
    witness: number;
    span: Span;
}
export interface FeminineFinal {
    part: number;
    witness: number;
    entry: string;
    plural: string;
    gender: "f";
}
export interface GunaAddress {
    part: number;
    head: string;
    whole_count: number;
    pair_count: number;
    whole_contexts: number;
    whole_forms: number;
    contexts: number;
    forms: number;
}
export interface FeminineConcord {
    part: number;
    witness: number;
    span: Span;
}
export interface Prohibitive {
    particle: number;
    verb: number;
    entry: string;
}
export interface OptativeSingular {
    verb: number;
    witness: string;
    entry: string;
}
export interface NominalSingular {
    part: number;
    witness: string;
    entries: string[];
}
export interface NominalNumber {
    part: number;
    witness: string;
    entries: string[];
}
export interface NasalCase {
    part: number;
    witness: string;
    entries: string[];
    nasal: "n" | "ṇ";
}
export interface PresentVerb {
    part: number;
    witness: string;
    entries: string[];
    stem: string;
    series: "P" | "A";
}
export interface ObliqueDual {
    part: number;
    stem: string;
    groups: {
        gender: "f" | "m" | "n";
        witnesses: string[];
        entries: string[];
    }[];
}
export interface LongFeminine {
    part: number;
    witness: string;
    entries: string[];
}
export interface FeminineOblique {
    part: number;
    witness: string;
    entries: string[];
}
export interface NameWitness {
    id: string;
    lemma: string;
    gender: "m" | "n" | "f";
}
export interface NamedInflection {
    part: number;
    witnesses: string[];
    entries: string[];
}
export interface IndeclinableWitness {
    id: string;
    lemma: string;
}
export interface IndeclinableWord {
    part: number;
    witness: string;
    entry: string;
}
export interface PresentPassive {
    part: number;
    stem: string;
    witness: string;
    entry: string;
}
export type FutureVerb = PresentVerb;
export interface CompoundName {
    part: number;
    first: string;
    head: "śarman" | "varman";
    witnesses: string[];
    rules: string[];
    entries: string[];
}
export interface CommandAddress {
    verb: number;
    address: number;
    nominative: string;
    accusative: string;
}
export interface MemberAddress {
    cue: number;
    first: number;
    address: number;
    nominative: string;
    accusative: string;
}
export type ContextAddress = MemberAddress;
export interface ParticlePair {
    part: number;
    word: number;
    forms: [string, string];
    count: number;
    others: number;
}
export interface AnalysisPath extends Omit<Interpretation, "parts" | "rank"> {
    parts: AnalyzedPart[];
    division_preference?: DivisionPreference;
    compound_preference?: {
        span: Span;
        previous: {
            key: string[];
            contexts: number;
            forms: number;
        };
        selected: {
            key: string[];
            contexts: number;
            forms: number;
        };
    };
    homorganic_preference?: HomorganicPreference;
    pronominal_preference?: PronominalPreference;
    shared_onset_preference?: SharedOnsetPreference;
    independent_division?: IndependentDivision;
    guna_preference?: GunaPreference;
    parallel_limits?: ParallelLimits;
    three_member_preference?: ThreeMemberPreference;
    head_agreement?: HeadAgreement;
    hiatus_case?: HiatusCase;
    instrumental_vowel?: InstrumentalVowel;
    final_member_preference?: FinalMemberPreference;
    dental_case?: DentalCase;
    genitive_visarga?: GenitiveVisarga;
    feminine_concord?: FeminineConcord;
    guna_address?: GunaAddress;
    case_series?: CaseSeries;
    eye_members?: EyeMembers;
    weak_genitive?: WeakGenitive;
    an_dual?: AnDual;
    visarga_concord?: VisargaConcord;
    descriptive_members?: DescriptiveMembers;
    contextual_wholes?: ContextualWholes;
    nominal_visarga?: NominalVisarga;
    oblique_visarga?: ObliqueVisarga;
    r_loss?: RLoss;
    personal_stem?: PersonalStem;
    neighbor_pair?: NeighborPair;
    division_neighbor?: DivisionNeighbor;
    nominal_division?: NominalDivision;
    demonstrative_agreement?: DemonstrativeAgreement;
    cardinal_agreement?: CardinalAgreement;
    comparative_vat?: ComparativeVat;
    head_case?: HeadCase;
    dental_number?: DentalNumber;
    relative_plural?: RelativePlural;
    epithet_members?: EpithetMembers;
    passive_heads?: PassiveHeads;
    feminine_relatives?: FeminineRelatives;
    repeated_singulars?: RepeatedSingulars;
    chained_finals?: ChainedFinals;
    local_singular?: LocalSingular;
    feminine_final?: FeminineFinal;
    prohibitive?: Prohibitive;
    optative_singular?: OptativeSingular;
    nominal_singular?: NominalSingular;
    nominal_number?: NominalNumber;
    nasal_case?: NasalCase;
    present_verb?: PresentVerb;
    oblique_dual?: ObliqueDual;
    long_feminine?: LongFeminine;
    compound_name?: CompoundName;
    feminine_oblique?: FeminineOblique;
    named_inflection?: NamedInflection;
    indeclinable_word?: IndeclinableWord;
    present_passive?: PresentPassive;
    future_verb?: FutureVerb;
    command_address?: CommandAddress;
    member_address?: MemberAddress;
    context_address?: ContextAddress;
    particle_pair?: ParticlePair;
    rank: [syntax: number, predictions: number, signals: number, evidence: number, uncoveredParts: number];
    member_forms?: (string | null)[];
    attested_member_forms?: (string | null)[];
    perfect_forms?: (string | null)[];
    perfect_contacts?: SpacedPerfectContact[];
    pada_forms?: (string | null)[];
    pada_edits?: PadaEdit[];
}
export interface PadaEdit {
    kind: "perfect" | "privative" | "stop" | "final_r";
    parts: Span;
    span: Span;
    forms: string[];
    rules: string[];
}
export interface SpacedPerfect {
    before: number;
    after: number;
    span: Span;
    form: string;
    readings: {
        entry: Entry;
        features: AnalyzedCandidate["features"];
    }[];
}
export interface SpacedPerfectContact extends SpacedPerfect {
    auxiliary_part: number;
    junction: Junction;
}
export interface GapRecovery {
    unknown: number;
    prior: AnalysisPath;
    donor: AnalysisPath;
    fill: import("./attested-gaps.js").GapFill;
}
export interface ShortPair {
    first: number;
    basis: "pronoun" | "compound" | "nasal" | "sequence";
    left: number[];
    right: number[];
    exact: number;
    contexts: number;
    internal: number | null;
    outgoing: number | null;
}
export interface PrefixLemma {
    lemma: string;
    hosts: string[];
    witness: Entry;
}
interface InterpretationResult<Path> {
    text: string;
    edition: string;
    words: Word[];
    unknown: number[];
    explored: number;
    truncated: boolean;
    unmatched: number[];
    paths: Path[];
}
export interface Syntax {
    readings: ParseReading[];
    status: "uncovered" | "conflict" | "compatible";
    truncated: boolean;
}
export interface ParseReading {
    ids: string[];
    relations: {
        head: number;
        dependent: number;
        role: "kartṛ" | "karman";
    }[];
    anvaya: number[];
}
export type Edit = {
    kind: "equal" | "replace";
    left: Word;
    right: Word;
} | {
    kind: "delete";
    left: Word;
    right: null;
} | {
    kind: "insert";
    left: null;
    right: Word;
};
export interface ConcordanceGroup {
    lemma: string;
    certain: number[];
    possible: number[];
}
export interface PersonalName {
    word: number;
    part: number;
    span: Span;
    form: string;
    lemma: string;
    gender: "m" | "f";
    candidates: number[];
    rule: string;
    article: string;
    marker: string;
    divided: 0;
}
export interface LexicalDesignation extends Omit<PersonalName, "article" | "marker" | "divided"> {
    divided: number;
    address: string;
    basis: "primary" | "person";
}
export interface ContactDesignation extends Pick<LexicalDesignation, "word" | "part" | "span" | "form" | "lemma" | "gender" | "address" | "basis" | "candidates"> {
    first: number;
    incoming: number[];
    outgoing: number[];
}
export interface InternalDesignation extends Pick<LexicalDesignation, "word" | "part" | "span" | "form" | "lemma" | "gender" | "address" | "basis" | "rule"> {
    first: number;
    heads: number[];
    following: number;
    cue: boolean;
    contact: Span;
    final_n?: import("./designation-proposals.js").DesignationFinalN;
}
export type AttestedDivision = {
    index: number;
    part: number;
    span: Span;
    forms: [whole: string, left: string, right: string];
    contact: Span;
    rule: string;
    left: number;
    right: number;
    contexts: number;
    exact: number;
} & ({
    basis: "compound";
    whole: number;
} | {
    basis: "sequence";
    whole?: never;
});
export interface FunctionDivision {
    index: number;
    part: number;
    forms: [whole: string, left: string, right: string];
    span: Span;
    rule: string;
    contact: Span;
    left: number;
    right: number;
    pair: number;
    intact: number;
    cells: [left: string, right: string];
    votes: [left: number, right: number];
    totals: [left: number, right: number];
}
export interface AdjacentCuts {
    index: number;
    start: number;
    removed: number;
    inserted: number;
    span: Span;
    cells: string[];
}
export interface JoinedWord {
    kind: "indeclinable" | "participle";
    part: number;
    form: string;
    span: Span;
    internal: number | null;
    pair: number;
    witnesses: string[];
    count: number;
    invariant: number;
}
export interface VowelChoice {
    index: number;
    divided: true;
    part: number;
    span: Span;
    rule: string;
    contact: Span;
    whole: number;
    stem: number;
    head: number;
    forms: [whole: string, left: string, head: string];
    intact_counts: [contexts: number, forms: number, exact: number];
    pair_counts: [contexts: number, forms: number, exact: number];
}
export interface ResultByOperation {
    capabilities: {
        name: "Sarvagya";
        edition: string;
        operations: Operation[];
        encoding: "IAST";
        span_unit: "utf8_byte";
        entries: number;
        rules: number;
    };
    transliterate: {
        text: string;
        units: TransliterationUnit[];
    };
    dictionary_lookup: {
        analyses: Entry[];
    };
    sandhi_join: {
        joins: Join[];
    };
    sandhi_split: {
        splits: Split[];
        truncated: boolean;
    };
    segment: {
        words: Word[];
        paths: {
            parts: SegmentPart[];
        }[];
        truncated: boolean;
        unknown: number[];
    };
    compound: {
        readings: Compound[];
    };
    derive: {
        derivations: Trace[];
        coverage: "attested" | "uncovered";
    };
    parse: Syntax & {
        words: Word[];
    };
    search: {
        hits: {
            word: Word;
            reasons: string[];
        }[];
    };
    discourse: {
        words: Word[];
        matches: {
            relation: string;
            indices: number[];
            source: string;
        }[];
    };
    vedic_check: {
        matches: {
            left: Word;
            right: Word;
            source: "sv.ee381ceba19db987";
        }[];
        blocked: number[];
    };
    collate: {
        edits: Edit[];
        distance: number;
    };
    continue_verse: {
        key: string;
        mode: "none" | "initial" | "vowel";
        indices: number[];
    };
    concordance: {
        groups: ConcordanceGroup[];
        unknown: Word[];
    };
    review: {
        words: Word[];
        checks: {
            index: number;
            status: "accepted" | "retry" | "uncovered";
            alternatives: string[];
        }[];
        first_issue: number | null;
    };
    generate: {
        sentences: {
            text: string;
            ids: string[];
        }[];
        truncated: boolean;
    };
    sense: {
        word: Word;
        candidates: {
            id: string;
            evidence: string[];
        }[];
        status: "uncovered" | "preferred" | "ambiguous";
    };
    alankara: {
        repetitions: {
            kind: "word" | "consonant" | "ending";
            key: string;
            spans: Span[];
        }[];
    };
    scan: {
        nuclei: {
            vowel: string;
            span: Span;
        }[];
        unknown: Span[];
    };
    identify_meter: {
        meter: "anuṣṭubh";
        checks: {
            pada: number;
            position: number;
            expected: "L" | "G";
            observed: "L" | "G" | "?";
        }[];
        compatible: boolean;
        source: "sv.033d028abd00cb36";
    };
    answer: {
        answers: {
            value: string;
            path: number[];
        }[];
        truncated: boolean;
    };
    align: {
        pairs: {
            left: Word[];
            right: Word[];
            source: string;
        }[];
        unlinked_left: number[];
        unlinked_right: number[];
    };
    bracket: {
        trees: string[];
        truncated: boolean;
    };
    translate: {
        units: {
            word: Word;
            glosses: string[];
        }[];
        unresolved: number[];
    };
    annotate: {
        annotations: {
            words: Word[];
            kind: MarkKind;
            value: string;
            source: string;
        }[];
        unmarked: number[];
    };
    read: {
        text: string;
        edition: string;
        words: Word[];
        unknown: number[];
        truncated: boolean;
        paths: {
            parts: SegmentPart[];
            junctions: Junction[];
            syntax: Syntax;
        }[];
    };
    morphosyntax: {
        words: Word[];
        analyses: Entry[][];
        unknown: number[];
        readings: FrameReading[];
        status: Syntax["status"];
        truncated: boolean;
    };
    dictionary: {
        total: number;
        entries: Entry[];
        next: number | null;
    };
    interpret: InterpretationResult<Interpretation>;
    analyze: InterpretationResult<AnalysisPath> & {
        spaced_perfects?: SpacedPerfect[];
        grammatical_words?: import("./grammatical-words.js").GrammaticalWord[];
        personal_names?: PersonalName[];
        designations?: LexicalDesignation[];
        internal_designations?: InternalDesignation[];
        gap_recovery?: GapRecovery;
        short_pair?: ShortPair;
        prefix_word?: import("./prefix-words.js").PrefixWord;
        prefix_lemma?: PrefixLemma;
        contact_designation?: ContactDesignation;
        division_choice?: AttestedDivision;
        function_division?: FunctionDivision;
        adjacent_cuts?: AdjacentCuts;
        joined_word?: JoinedWord;
        vowel_choice?: VowelChoice;
        context_choice?: import("./word-transitions.js").GrammaticalPreference;
    };
    metre: {
        lines: MetreLine[];
        unknown: Span[];
        matches: {
            id: string;
            source: string;
            padas: string[];
        }[];
    };
    paradigm: {
        edition: string;
        lemma: string;
        series: ParadigmSeries;
        coverage: "none" | "partial" | "complete";
        cells: ParadigmCell[];
    };
}
export type ErrorCode = "invalid_data" | "invalid_input" | "unsupported" | "resource_limit";
export interface Failure {
    schema_version: 2;
    error: {
        code: ErrorCode;
        message: string;
    };
}
export type Success<O extends Operation = Operation> = {
    [K in O]: {
        schema_version: 2;
        operation: K;
        result: ResultByOperation[K];
    };
}[O];
export type Envelope = Success | Failure;
export {};
