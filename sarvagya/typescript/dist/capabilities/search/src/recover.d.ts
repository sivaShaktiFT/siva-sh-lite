import type { AnalysisPath } from "../../../protocol.js";
import { type Proposal, type SearchOptions } from "./index.js";
import { type LexicalHit, type VerseEvidence } from "./policy.js";
export interface Dictionary {
    forms(form: string): Promise<readonly LexicalHit[]> | readonly LexicalHit[];
    headword?(form: string): Promise<boolean> | boolean;
}
export interface SearchResult {
    original: AnalysisPath[];
    proposals: Proposal[];
    evidence: VerseEvidence[];
    readings: AnalysisPath[];
}
export declare function recover(form: string, dictionary: Dictionary, options?: SearchOptions): Promise<SearchResult>;
