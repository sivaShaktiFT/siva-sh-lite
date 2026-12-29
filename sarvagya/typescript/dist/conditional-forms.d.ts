export interface ConditionalForm {
    lemma: string;
    person: string;
    number: string;
    base: string;
    ending: string;
    form: string;
    future_id: string;
    source: string;
}
export declare function conditionalForms(lemma: string): ConditionalForm[] | undefined;
