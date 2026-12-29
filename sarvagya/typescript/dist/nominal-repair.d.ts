import type { NominalCellProposal } from "./nominal-cells.js";
import type { AnalysisPath } from "./protocol.js";
export declare function nominalRepair(text: string, prior: AnalysisPath, expanded: AnalysisPath, proposals: readonly NominalCellProposal[]): number | undefined;
