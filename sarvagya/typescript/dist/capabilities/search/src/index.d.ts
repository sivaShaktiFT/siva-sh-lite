export interface SearchStep {
    from: string;
    anchor: string;
    side: "left" | "right";
    remainder: string;
    rule: string | null;
}
export interface Proposal {
    form: string;
    steps: SearchStep[];
}
export interface SearchOptions {
    depth?: number;
    strategy?: "ranked" | "layered";
}
declare function propose(form: string, { depth, strategy }?: SearchOptions): Proposal[];
export declare const search: Readonly<{
    propose: typeof propose;
    layered(form: string): Proposal[];
    candidates(form: string, options?: SearchOptions): string[];
}>;
export {};
