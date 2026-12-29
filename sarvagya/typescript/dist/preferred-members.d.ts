import type { AnalysisPath } from "./protocol.js";
export interface PreferredMembers {
    lexical: (string | null)[];
    cited: (string | null)[];
    pada: (string | null)[];
}
export declare function preferredMembers(path: AnalysisPath): PreferredMembers | undefined;
