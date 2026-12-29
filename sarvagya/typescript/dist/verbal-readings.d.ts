import type { Entry } from "./protocol.js";
export interface VerbalReading {
    entry: Entry;
    root: string;
    witness: string;
}
export declare function verbalReadings(form: string): VerbalReading[];
export interface VerbalContact {
    rule: string;
    readings: VerbalReading[];
}
export declare function verbalContactReadings(printed: string, following: string): VerbalContact | undefined;
export declare function participialMembers(form: string): VerbalReading[];
