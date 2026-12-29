import type { AnalysisPath, Span } from "./protocol.js";
export interface DeicticRoleRow {
    key: "form" | "lemma";
    value: string;
    slot: "head" | "stem";
    bound: number;
    free: number;
}
export interface DeicticRole {
    word: number;
    part: number;
    head: number;
    span: Span;
    rule: string;
    form: "tad";
    role: "stem";
    slot: DeicticRoleRow["slot"];
    evidence: DeicticRoleRow[];
}
export declare class DeicticRoles {
    #private;
    private constructor();
    static create(rows: readonly DeicticRoleRow[]): DeicticRoles | undefined;
    select(text: string, path: AnalysisPath): DeicticRole[] | undefined;
}
