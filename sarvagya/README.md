# Sarvagya

Sarvagya is a Sanskrit research toolkit for analysing Sanskrit literature. Convert scripts, look up words, inspect alternative sandhi splits and grammatical readings, and scan metre.

## Use Sarvagya

Install `@siva-sh/sarvagya` from npm.

```sh
npm install @siva-sh/sarvagya
```

```ts
import { transliterate } from "@siva-sh/sarvagya/transliteration";
import { lookup } from "@siva-sh/sarvagya/dictionary";

const { text } = transliterate({
  from: "DEV", to: "IAST_EXTENDED", text: "रामः"
});
console.log(text); // rāmaḥ
console.log(lookup({ text }).analyses);
```

## Capabilities

Append the path below to `@siva-sh/sarvagya`. Each operation takes its own input fields and returns the result directly.
The root import still provides `Sarvagya` for versioned requests.

| Path | Available operations |
| --- | --- |
| `/transliteration` | `transliterate` |
| `/analysis` | `analyze`, `interpret`, `read`, `capabilities` |
| `/sandhi` | `sandhiJoin`, `sandhiSplit`, `segment` |
| `/dictionary` | `lookup`, `dictionary` |
| `/search` | `searchText`, `concordance`, `search.layered`, `recover` |
| `/morphology` | `compound`, `morphosyntax` |
| `/grammar` | `paradigm`, `derive`, `generate` |
| `/syntax` | `parse`, `bracket`, `discourse` |
| `/semantics` | `sense`, `answer`, `translate` |
| `/metre` | `metre`, `scan`, `identifyMeter` |
| `/poetics` | `alankara`, `continueVerse` |
| `/text` | `align`, `collate`, `annotate`, `review`, `vedicCheck` |

For a joined word, supply a function that looks up exact forms in your own
dictionary. The following example provides just one extra form.

```ts
import { recover } from "@siva-sh/sarvagya/search";

const { readings } = await recover("karmaṇyevādhikāraste", {
  forms: word => word === "adhikāraḥ" ? [{ lemma: "adhikāra", tag: "m.nom.sg" }] : []
}, { strategy: "layered" });
console.log(readings[0]?.parts.map(part => part.form));
// ["karmaṇi", "eva", "adhikāraḥ", "te"]
```

An empty list means the word remains unresolved. Check alternative readings
before choosing the sense that fits your verse.

## Benchmarks

**SOTA score** shows the highest result we measured from another toolkit on the same examples. These comparisons cover the tested samples only.

| Task | Sample | Sarvagya | SOTA score |
| --- | --- | ---: | ---: |
| Exact first word sequence | Selected passages | 109/110 (99.09%) | 41/110 (37.27%) |
| Exact first word sequence for a multiword token | Sanskrit-UFAL | 40/259 (15.44%) | 35/259 (13.51%) |
| First two-part split with `sandhiSplit` | Sanskrit-UFAL two-word tokens | 19/183 (10.38%) | 31/183 (16.94%) |
| Noun lemma, gender, case and number | Sanskrit-UFAL nouns and proper nouns | 114/507 (22.49%) | 372/507 (73.37%) |
| Verb lemma, person and number | Sanskrit-UFAL finite verbs | 79/177 (44.63%) | 133/177 (75.14%) |
| Exact form sets per cell | Declensions of *rāma* and *phala* | 47/48 (97.92%) | 47/48 (97.92%) |

The first two rows score the first word sequence returned by `analyze`. For isolated words, we check all readings in Sarvagya’s first five paths and all dictionary readings from the comparator. We convert the comparator’s word-final *s* to *ḥ* for split comparisons. Sanskrit-UFAL uses the Universal Dependencies 2.17 test split.

### Transliteration and metre

| Task | Sarvagya | SOTA score |
| --- | ---: | ---: |
| Exact transliteration agreement | 914/942 (97.03%) | 743/942 (78.87%) |
| Byte-identical round trips where a reverse conversion exists | 709/904 (78.43%) | 730/904 (80.75%) |
| Exact syllable weights, first reference set | 2,385/2,529 (94.31%) | 1,462/2,529 (57.81%) |
| Exact syllable weights, second reference set | 116/136 (85.29%) | 114/136 (83.82%) |
| Correct metre and weights on reviewed verses across three metres | 11/11 (100%) | 9/11 (81.82%) |
| Correct metre family on *Meghadūta* with 45 additional patterns | 110/122 (90.16%) | 110/122 (90.16%) |

Agreement compares both systems with the same fixed reference. The transliteration score counts 38 unsupported outputs as misses for the comparator. The scan rows compare weights alone. Requiring Sarvagya to recognize every input sign as well gives 2,330/2,529 (92.13%) on the first set.
