export type { SearchField, ConcordanceGroup } from "../../protocol.js";
export { search, type Proposal, type SearchOptions, type SearchStep } from "./src/index.js";
export { recover, type Dictionary as SearchDictionary, type SearchResult } from "./src/recover.js";
export { planLookups, evidenceFor, restoredDivisions, verseLimits, type LexicalHit } from "./src/policy.js";
export declare const searchText: import("../operation.js").Capability<"search">;
export declare const concordance: import("../operation.js").Capability<"concordance">;
