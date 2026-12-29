# Contributing to Model Atlas

For a broken link or a factual correction, [open an issue](https://github.com/chenxuh-autobot/llm-atlas/issues/new/choose) with the entry URL, the relevant sentence and a primary source. A page number or figure helps another reader verify it.

For a pull request, [preview locally](README.md#preview-locally) and keep the change focused on a concept or a related set of records. Write the main note in English. LLM entries also include a Chinese visual guide. Explain what problem the method solves, how it works and where the explanation stops applying. Use your own words. Preserve existing entry IDs and avoid copying paper figures without permission.

## Add an entry

Copy an entry from the appropriate track directory. Each file gives the entry a shareable URL such as `/llm/transformer/`. [Example entry](content/llm/transformer.json)

| Field | What to include |
| --- | --- |
| `id`, `track` | A stable ID matching the filename, with lowercase letters, digits, or hyphens. Use LLM, VLM, VLA, WM, or Agent as the track and put the file in its lowercase directory. |
| `date` | The month of the first cited release, formatted as YYYY-MM. For a preprint, use the month of its first version. |
| `title`, `subtitle`, `summary` | The topic name, a short subtitle, and a concise summary of how the method works or what it contributes. |
| `sections` | A `heading` and plain-text `body` for each section. An optional `formula` provides a formula or worked calculation and can include line breaks. |
| `prereqs` | IDs of existing entries to read first. Cross-track IDs are supported. Use an empty array for a starting point. |
| `sources` | The original paper or document `title`, its `url`, and a `locator` such as a section, figure, table, or page. Include a direct `pdf` link when available. |
| `model` | Optional. The specific model variant `name`, total parameters in billions as `parametersB`, a counting `note`, and the zero-based index `source` in the sources array. |

Detail pages link each cited document once and open its PDF directly when available. Supply the document’s full title and keep reading locators in the source record. `content/citation-titles.json` holds verified titles for sources used across the atlas, including model timeline links. Explicitly cited versions retain their version and reading locator.

New entries automatically appear in their track map, milestones, and search. Maintain topic questions, starting entries and groups in [topics.json](content/topics.json). Entries outside a group appear under More entries. The overview rows are in [shared.js](site/shared.js), and the connected overview is in [graph.js](site/graph.js). The build validates topic membership and timeline records. After building, run `node scripts/test-map.mjs` with Node 22.12 or newer to check search, path traversal, graph connectivity and timeline selection.

## Add an LLM visual guide

Add the same entry ID once in [the guide collection](content/guides/llm). Use a short `lead` to explain the question and contribution, a `heading` for the illustration, and a `reading` that walks through it. Use `detail` for the mechanism, and `limit` for the scope of the result or a counterexample. Distinguish teaching examples from measured results. Keep primary sources and locators in the original entry.

The optional math line is stored as `formula` (an empty string omits the line). Plain text is escaped at build time. Use `_{...}` and `^{...}` for multi-character scripts. Each `layout` uses an array of `rows`. See [the SVG renderer](scripts/plates.py) for the specialized architecture diagrams. Common formats are listed below.

| Layout | Rows |
| --- | --- |
| paths, slots, tokens | Each row starts with its label, followed by cells. Paths use arrows, slots align time or alternatives, tokens show successive transformations. A middle dot represents an empty slot. Prefix a cell with !0 through !5 to select coral, orange, blue, yellow, green or gray. |
| fork | Input and output in the first row, then one label per parallel branch. |
| tree | Input in the first row, then two labels for each path. |
| bars | A name, a positive numeric string and a display value for each bar. Use the same units throughout. |

Each guide also contains a `trace` with a specific `question`, `rows`, a one-line `result`, and an `explain` paragraph. Work through one example, change an assumption, or trace a tensor through a layer. Label illustrative numbers clearly and link the source of actual configurations. The [second SVG renderer](scripts/traces.py) supports three row kinds. Use `slots` to align columns, `flow` for sequential operations and `parallel` for a shared input, two to four branches and an output. Each row has a `name` (empty for parallel rows) and a `cells` array. Each cell has `text` and an optional numeric `color` from 0 to 5. Keep labels short enough to fit without shrinking below 15 SVG units.

Run the checks below. They verify that every LLM entry has a guide, that each SVG parses and that the static and map readers display the same content.

## Change a timeline

Use the [timeline catalog](content/timelines) for a model and [frameworks.json](content/frameworks.json) for an open-source project. See [selection and source rules](docs/reading-guide.md#read-the-model-timelines). Include the dated primary source. Identify the exact checkpoint and how its **total** parameter count was obtained. For sparse models, report active parameters separately. Keep models with undisclosed sizes off the parameter charts.

## Check a change

```sh
python3 scripts/build.py
python3 scripts/test-pages.py
node scripts/test-map.mjs
```

Check the entry on both a narrow and a wide screen. Open the linked paper at the cited section. For a UI change, include before and after screenshots. Never submit private Library exports.

## Publishing a fork

The build uses the GitHub repository owner and name for its public URLs. For a custom domain, set the repository variable `ATLAS_URL` to the full HTTPS site URL, including any path prefix. The generated sitemap is relative to that site. The project-level robots file only controls a host when served at its root. Replace [share.png](site/share.png) with your own 1280 × 640 image if you change the project's branding.
