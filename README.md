# Model Atlas

An open-source study guide to language models, vision-language models, vision-language-action models, and agents. Follow prerequisites through the knowledge map or read the papers in release order. Each entry explains the concept and points to relevant sections of the original English-language papers.

[Knowledge Map](https://chenxuh-autobot.github.io/llm-atlas/) · [Milestones](https://chenxuh-autobot.github.io/llm-atlas/#/history) · [Model Timelines](https://chenxuh-autobot.github.io/llm-atlas/#/charts) · [Fork this repository](https://github.com/chenxuh-autobot/llm-atlas/fork)

![Model Atlas knowledge map and entry index](docs/atlas-preview.png)

## Where to start

| Track | Guiding question | Reading path |
| --- | --- | --- |
| LLM | How does a token read its context? How can multiple experts take the place of one feed-forward network? | [Transformer](content/llm/transformer.json) → [Position-Wise Feed-Forward Network](content/llm/ffn.json) → [Switch Transformer](content/llm/switch.json) |
| VLM | How can an image be represented so a model can match it with text or generate a description? | [CLIP](content/vlm/clip.json) → [Flamingo](content/vlm/flamingo.json) → [BLIP-2](content/vlm/blip2.json) |
| VLA | How does a robot turn a camera observation and an instruction into an action? | [RT-1](content/vla/rt1.json) → [RT-2](content/vla/rt2.json) → [OpenVLA](content/vla/openvla.json) |
| Agent | How do retrieved documents, tool outputs, and environmental feedback inform the next decision? | [RAG](content/agent/rag.json) → [ReAct](content/agent/react.json) → [Reflexion](content/agent/reflexion.json) |

The overview shows selected entries. Solid arrows represent direct prerequisites, and dashed arrows span intermediate entries. Select **All Links** to reveal shortcut connections. Hover over a node or use Tab to highlight its connections. Drag the map to pan or select **Fit Map** to see the full graph. Each track shows all of its entries, and entry pages list related topics across tracks.

The LLM track draws on version 19 of *A Survey of Large Language Models* by Zhao et al. Figure 2 traces four stages of language modeling. Sections 4–7 cover pretraining, adaptation, utilization, and evaluation. Entries across all four tracks link to their primary sources. [Survey PDF](https://arxiv.org/pdf/2303.18223v19)

## LLM reading paths

Use the **Topic** selector on the LLM map to browse a smaller graph and index. Entry pages link to prerequisites across topics. [Open the LLM map](https://chenxuh-autobot.github.io/llm-atlas/#/track/LLM)

- **Statistical and neural foundations** — Follow [Kneser–Ney backoff](content/llm/kneser-ney.json), [the neural probabilistic language model](content/llm/nplm.json), [Word2Vec](content/llm/word2vec.json), and [ELMo](content/llm/elmo.json) to see how models represent words and context.
- **Sequence models and tokenization** — Read [LSTM](content/llm/lstm.json), [Seq2Seq](content/llm/seq2seq.json), [Additive Attention](content/llm/alignment.json), and [Transformer](content/llm/transformer.json). [BPE](content/llm/bpe.json) and [SentencePiece](content/llm/sentencepiece.json) explain the units these models process.
- **Pretraining and scale** — Compare [GPT-2](content/llm/gpt2.json), [T5](content/llm/t5.json), [Chinchilla](content/llm/chinchilla.json), and [PaLM](content/llm/palm.json). Continue with [OLMo](content/llm/olmo.json) and [DataComp-LM](content/llm/dclm.json) for training artifacts and data quality.
- **Distributed training and sparse experts** — Read [Megatron-LM](content/llm/megatron-lm.json), [ZeRO](content/llm/zero.json), [GShard](content/llm/gshard.json), and [Switch Transformer](content/llm/switch.json) for parallel computation, sharded state, and expert routing.
- **Attention and serving** — Compare [MQA](content/llm/mqa.json), [GQA](content/llm/gqa.json), and [MLA](content/llm/mla.json). [FlashAttention](content/llm/flashattention.json) and [PagedAttention](content/llm/pagedattention.json) cover the attention computation and cache allocation.
- **Adaptation, reasoning, and evaluation** — Start with [FLAN](content/llm/flan.json), [LoRA](content/llm/lora.json), and [InstructGPT](content/llm/instructgpt.json). Then follow [GRPO](content/llm/deepseekmath.json) to [DeepSeek-R1](content/llm/deepseek-r1.json), and compare what [HELM](content/llm/helm.json) and [GPQA](content/llm/gpqa.json) measure.

### Follow a token through an LLM

Start with the [embedding and LM head](content/llm/lm-head.json), then read [scaled attention](content/llm/attention.json), [causal masks](content/llm/attention-masks.json), and [residual stream and normalization](content/llm/transformer-normalization.json). The [autoregressive modeling entry](content/llm/causal-lm.json) works through target shifting and cross-entropy. [Sampling](content/llm/decoding.json) and the [KV cache](content/llm/kv-cache.json) cover inference.

To see how the training signal changes after pretraining, compare [supervised fine-tuning](content/llm/sft.json), [DPO](content/llm/dpo.json), [RL with verifiable rewards](content/llm/rlvr.json), and [on-policy distillation](content/llm/on-policy-distillation.json). [Pass@k](content/llm/pass-at-k.json) explains how to interpret scores from multiple sampled attempts.

## Maintain your own copy

1. Select **Fork** to create a copy in your GitHub account. You can also clone the repository or use **Code → Download ZIP**.
2. In your fork, go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**. If needed, enable workflows in the **Actions** tab.
3. Open **Actions → Build and publish atlas → Run workflow**, or commit a change to `main`. The URL appears in **Settings → Pages** after deployment. Subsequent pushes to `main` publish updates automatically.
4. Open an entry on your own site and select **Edit on GitHub**. Edit its JSON file and commit. The next build updates the map, milestone list, index, and timelines using the content in your fork.

To contribute upstream, open a pull request from your fork. The build validates entry structure, references, and prerequisite relationships.

## Preview locally

Install Python 3.9 or newer and Git. The build uses the Python standard library.

```sh
git clone https://github.com/chenxuh-autobot/llm-atlas.git
cd llm-atlas
python3 scripts/build.py
python3 -m http.server 8000 --directory dist
```

Rerun the build and refresh after editing. The build bundles all entries and site assets. To open linked paper PDFs, use an internet connection. [Open the local preview](http://localhost:8000)

## Add an entry

Copy an entry from the appropriate track directory. Each file gives the entry a shareable URL such as `#/entry/transformer`. [Example entry](content/llm/transformer.json)

| Field | What to include |
| --- | --- |
| `id`, `track` | A stable ID matching the filename, with lowercase letters, digits, or hyphens. Use LLM, VLM, VLA, or Agent as the track and put the file in its lowercase directory. |
| `date` | The month the cited paper first appeared, formatted as YYYY-MM. For a preprint, use the month of its first version. |
| `title`, `subtitle`, `summary` | The topic name, a short description, and the research motivation. |
| `sections` | A `heading` and plain-text `body` for each section. An optional `formula` provides a formula or worked calculation and can include line breaks. |
| `prereqs` | IDs of existing entries to read first. Cross-track IDs are supported. Use an empty array for a starting point. |
| `sources` | The original paper `title`, landing-page `url`, online `pdf`, and a `locator` such as a section, figure, table, or page. |
| `model` | Optional. The specific model variant `name`, total parameters in billions as `parametersB`, a counting `note`, and the zero-based index `source` in the sources array. |

New entries automatically appear in their track map, milestones, and search. The overview uses the curated `overview` list in [graph.js](site/graph.js).

## Read the model timelines

The horizontal axis records when each paper first appeared. The vertical axis shows the reported total parameter count of a named model variant on a logarithmic scale. Each chart uses its own axis range. To inspect a variant, select a point or expand the data table for counts and sources. Each chart is downloadable as SVG.

Parameter count describes model size. To compare capabilities, consult the tasks, data, and evaluation settings. For mixture-of-experts models, read both the total count and the number of parameters active per token. Multimodal totals can include frozen vision and language components. The LLM timeline also labels the early Transformer translation model as an architectural precursor.

## License

Original code and study notes are under the [MIT License](LICENSE). Linked papers retain their respective licenses. The graph layout uses [Dagre 3.1.4](site/vendor/dagre/LICENSE), bundled with the site.
