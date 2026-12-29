export interface DependencyModel {
    readonly version: number;
    readonly labels: readonly string[];
    readonly root: number;
    readonly classes: readonly (readonly [string, number])[];
    readonly heads: readonly number[];
    readonly relations: readonly number[];
}
export interface DependencyTree {
    heads: number[];
    labels: string[];
    score: number;
}
export declare class DependencyParser {
    #private;
    private constructor();
    static create(model: DependencyModel): DependencyParser | undefined;
    parse(forms: readonly string[]): DependencyTree | undefined;
}
