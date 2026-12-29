import type { Operation, RequestFields, ResultByOperation } from "../protocol.js";
export interface Capability<K extends Operation> {
    (fields: RequestFields[K]): ResultByOperation[K];
}
export declare function operation<K extends Operation>(op: K): Capability<K>;
