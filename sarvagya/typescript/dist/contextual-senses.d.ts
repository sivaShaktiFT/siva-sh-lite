export interface SenseVote {
    id: number;
    score: number;
    count: number;
    witness: number | null;
}
export interface SenseRanking {
    choice: number;
    basis: "context" | "frequency" | "order";
    excluded: number;
    votes: SenseVote[];
}
export declare function rankSenses(candidates: readonly number[], examples: readonly (readonly [string, number])[], queries: readonly string[]): SenseRanking[] | undefined;
