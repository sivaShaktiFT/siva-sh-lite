import type { Envelope } from "./protocol.js";
export declare function lostAttestedPair(prior: Envelope, expanded: Envelope, known: (left: string, right: string) => boolean): number | undefined;
