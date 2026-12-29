# siva.sh Lite

A **zero-dependency** Sanskrit research application with an integrated reader, search engine and grammatical analysis tools. As the community edition of [siva.sh](https://www.siva.sh), siva.sh Lite is designed to make Sanskrit literature and research accessible to everyone.

## Getting started

1. Install [Bun](https://bun.com/) 1.5 or later.
2. From the `siva-sh-lite` project directory, run the following command.

   ```sh
   bun start
   ```

3. Open the [library](http://127.0.0.1:3210/library) in your browser.

## Offline executables

The standalone reader includes the Sanskrit and English texts, search index, Sarvagya dictionary, analysis tools and fonts. It works offline from the first launch. You need a modern browser and the executable for your computer. Only links to external sites require internet access.

Extract the archive and run the executable from a terminal. Open [127.0.0.1:3210](http://127.0.0.1:3210/) in your browser and leave the terminal open while reading. Use `--port=0` to choose an available port or `--port=3211` to specify one. Press **Ctrl+C** to stop the reader.

### Building from source

With Bun 1.5 or later, run `bun compile` from the project directory. The command writes a single executable for your system to `bin/`. Run `bun run test:compiled` to verify it in a temporary directory.

| Command                            | Output                                     |
| ---------------------------------- | ------------------------------------------ |
| `bun compile`                      | An executable for the current computer     |
| `bun compile --target=windows-x64` | An executable for a specific target        |
| `bun compile --all`                | All six executables from the same snapshot |

Choose `linux`, `macos` or `windows` and append `-x64` or `-arm64`. Apple silicon uses `macos-arm64`. Bun may download a runtime when building for another platform. Rebuild after changing the bundled data. The [GitHub Pages build](.github/workflows/pages.yml) remains separate.

### Versioned builds

Push a version tag such as `v1.2.3` once its commit is on `main`. The [offline build workflow](.github/workflows/compile.yml) builds and tests each executable on a matching GitHub runner. Download the Linux and macOS `.tar.gz` archives or Windows `.zip` archives from the workflow run's **Artifacts** section.

After all six builds pass, the [Pages workflow](.github/workflows/pages.yml) verifies that the tag still points to the same commit on `main` and publishes the site from that commit. Untagged pushes to `main` skip both builds and deployment.

## Sangrah

Sangrah is a structured Sanskrit–English dataset in JSON-LD format, designed for reading, research and programmatic exploration. Its hierarchical structure allows applications and local AI models to navigate Sanskrit literature and its English translations.

### Catalogue structure

Start with the [catalogue](sangrah/index.jsonld) and follow `hasPart` to explore the collection. Each work, volume, chapter and section has an `index.jsonld` file at its reader path. Hymns, unsectioned chapters and individual sections contain their verses inline.

For example, to find verse 2.47 of the Bhagavad Gita, open [chapter 2](sangrah/bhagavad-gita/2/index.jsonld) and look for the entry with `position` set to `47`.

| Property                          | Meaning                                                                  |
| --------------------------------- | ------------------------------------------------------------------------ |
| `@id` and `url`                   | Canonical siva.sh address                                                |
| `isPartOf` and `hasPart`          | Links to the parent and its constituent parts                            |
| `name` and `alternativeHeadline`  | English and Sanskrit titles, where available                             |
| `position`                        | Number in the source, with gaps preserved                                |
| `text` and `workTranslation.text` | Sanskrit original and English translation                                |
| `lite:kind`                       | Structural role, such as chapter or section                              |
| `lite:total*`                     | Edition totals, where available. The snapshot may contain fewer entries. |
| `lite:pairs`                      | Number of Sanskrit–English verse pairs in the snapshot                   |
| `lite:sha256`                     | SHA-256 checksum of the referenced child file                            |

The bundled snapshot may differ from the current edition on [siva.sh](https://www.siva.sh). When running from source with `bun start`, update the local files and their checksums, then open **Source** and select **Refresh index**.

## Sarvagya

Sarvagya is a Sanskrit research toolkit for exploring and analysing Sanskrit literature. It supports transliteration, dictionary lookup, sandhi analysis, grammatical interpretation, metre identification and sound pattern analysis.

## Development

The reader, search engine, local server and static site builder are in `app/src`. Fonts are bundled in `app/fonts`. Bun provides the formatter, linter, type checker and test runner.

Only type checking requires Bun’s type definitions. Install them locally without changing the project manifest.

```sh
bun add --no-save --ignore-scripts "@types/bun@$(bun --version)"
bun run format
bun run lint
bun run check
bun run test
```
