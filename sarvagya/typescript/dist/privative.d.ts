import type { AnalysisPath, Entry, Junction, Span } from "./protocol.js";
type Prefix = "a" | "an";
export declare function evidencePrivativePrefix(form: string): Prefix | undefined;
type TypedPrivativeFeatures = {
    pos: string;
    basis: "overlay";
    inflection: "predicted";
    case?: string;
    number?: string;
    gender?: string;
};
interface PrivativeBase {
    prefix: Prefix;
    base: string;
    lemma: string;
    projection?: TypedPrivativeFeatures;
    absolutive?: true;
}
interface LinkedPrivative {
    prefix: Prefix;
    base: string;
    lemma: string;
    hosts: readonly string[];
    hostBytes: number;
}
export type PrivativeLinks = ReadonlyMap<string, LinkedPrivative>;
export declare function declaredPrivative({ id, tag }: Entry): Prefix | undefined;
export declare function indexPrivativeLinks(rows: readonly (readonly [string, string])[], overlayById: (id: string) => Entry | undefined, privativeHosts?: readonly Entry[]): PrivativeLinks;
export declare function projectedPrivative(entry: Entry): (PrivativeBase & {
    projection: TypedPrivativeFeatures;
}) | undefined;
export declare function privativeBase(entry: Entry): PrivativeBase | undefined;
export declare const bundledPrivativeBases: ReadonlyMap<string, ReadonlySet<string>>;
export declare function incomingByPart(junctions: readonly Junction[]): Map<number, Junction[]>;
export interface PrivativeDivision {
    part: number;
    candidate: number;
    entry: string;
    forms: [prefix: string, base: string];
    spans: [prefix: Span, base: Span];
    hosts: string[];
    rules: string[];
    onset: "literal" | "shared" | "marked";
}
export declare function privativeDivisions(text: string, path: AnalysisPath): PrivativeDivision[] | undefined;
export {};
