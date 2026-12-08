# Model Atlas

An open-source study guide to language models, vision-language models, vision-language-action models, and agents. Follow prerequisites through the knowledge map or read milestones in release order. Each entry explains the concept and points to relevant sections of original papers or official specifications.

[Knowledge Map](https://chenxuh-autobot.github.io/llm-atlas/) · [Milestones](https://chenxuh-autobot.github.io/llm-atlas/#/history) · [Model Timelines](https://chenxuh-autobot.github.io/llm-atlas/#/charts) · [Fork this repository](https://github.com/chenxuh-autobot/llm-atlas/fork)

![Model Atlas knowledge map and entry index](docs/atlas-preview.png)

## Where to start

| Track | Guiding question | Reading path |
| --- | --- | --- |
| LLM | How does a token read its context? How can multiple experts take the place of one feed-forward network? | [Transformer](content/llm/transformer.json) → [Position-Wise Feed-Forward Network](content/llm/ffn.json) → [Switch Transformer](content/llm/switch.json) |
| VLM | How can an image be represented so a model can match it with text or generate a description? | [CLIP](content/vlm/clip.json) → [Flamingo](content/vlm/flamingo.json) → [BLIP-2](content/vlm/blip2.json) |
| VLA | How does a robot turn a camera observation and an instruction into an action? | [RT-1](content/vla/rt1.json) → [RT-2](content/vla/rt2.json) → [OpenVLA](content/vla/openvla.json) |
| Agent | How does a language model use tools and observations to complete a task? | [The Agent Loop](content/agent/agent-loop.json) → [ReAct](content/agent/react.json) → [Reflexion](content/agent/reflexion.json) |

The overview shows selected entries. Solid arrows represent direct prerequisites, and dashed arrows span intermediate entries. Select **All Links** to reveal shortcut connections. Hover over a node or use Tab to highlight its connections. Drag the map to pan or select **Fit Map** to see the full graph. Each track shows all of its entries, and entry pages list related topics across tracks.

The LLM track draws on version 19 of *A Survey of Large Language Models* by Zhao et al. Figure 2 traces four stages of language modeling. Sections 4–7 cover pretraining, adaptation, utilization, and evaluation. Entries across all four tracks link to their primary sources. [Survey PDF](https://arxiv.org/pdf/2303.18223v19)

## LLM reading paths

Use the **Topic** selector on the LLM map to browse a smaller graph and index. Entry pages link to prerequisites across topics. [Open the LLM map](https://chenxuh-autobot.github.io/llm-atlas/#/track/LLM)

| Topic | What to read |
| --- | --- |
| [Basic Concepts](https://chenxuh-autobot.github.io/llm-atlas/#/track/LLM/basics) | Tokenization, attention, next-token prediction, [sampling](content/llm/decoding.json), the [KV cache](content/llm/kv-cache.json), and evaluation. |
| [Model Architecture](https://chenxuh-autobot.github.io/llm-atlas/#/track/LLM/architecture) | Recurrent and encoder–decoder models, Transformers, and sparse experts. See [Mamba](content/llm/mamba.json) for selective state spaces and [DeepSeek-V3](content/llm/deepseek-v3.json) for multi-token prediction. |
| [Pretraining](https://chenxuh-autobot.github.io/llm-atlas/#/track/LLM/pretraining) | Data quality, [AdamW](content/llm/adamw.json), [learning-rate schedules](content/llm/learning-rate-schedules.json), [mixed precision](content/llm/mixed-precision.json), and [pipeline parallelism](content/llm/pipeline-parallelism.json). |
| [Mid-Training](https://chenxuh-autobot.github.io/llm-atlas/#/track/LLM/mid-training) | [Targeted training curricula](content/llm/mid-training.json) and [context extension with YaRN](content/llm/yarn.json). See [OLMo 2](content/llm/olmo2-mid-training.json) and [GLM-5](content/llm/glm-5-mid-training.json) for concrete recipes. |
| [Post-Training](https://chenxuh-autobot.github.io/llm-atlas/#/track/LLM/post-training) | Instruction tuning, preference optimization, and distillation. Compare [PPO](content/llm/ppo.json), [STaR](content/llm/star.json), and [process supervision](content/llm/process-supervision.json). |
| [Model Inference](https://chenxuh-autobot.github.io/llm-atlas/#/track/LLM/inference) | [Prefill and decode](content/llm/prefill-decode.json), scheduling, cache reuse, quantization, speculative execution, and output constraints. |

### Follow a token through an LLM

Start with the [embedding and LM head](content/llm/lm-head.json), then read [scaled attention](content/llm/attention.json), [causal masks](content/llm/attention-masks.json), and [residual stream and normalization](content/llm/transformer-normalization.json). The [autoregressive modeling entry](content/llm/causal-lm.json) works through target shifting and cross-entropy. [Sampling](content/llm/decoding.json) and the [KV cache](content/llm/kv-cache.json) cover inference.

To see how the training signal changes after pretraining, compare [supervised fine-tuning](content/llm/sft.json), [DPO](content/llm/dpo.json), [RL with verifiable rewards](content/llm/rlvr.json), and [on-policy distillation](content/llm/on-policy-distillation.json). [Pass@k](content/llm/pass-at-k.json) explains how to interpret scores from multiple sampled attempts.

### Follow a request through model inference

Start with [prefill, decode, and serving latency](content/llm/prefill-decode.json). Compare [continuous batching](content/llm/continuous-batching.json), [chunked prefill](content/llm/chunked-prefill.json), and [disaggregation](content/llm/disaggregated-serving.json) to see how a server schedules a request alongside others.

For memory and reuse, read [PagedAttention](content/llm/pagedattention.json), [prefix caching](content/llm/prefix-caching.json), and [KV-cache quantization](content/llm/kv-cache-quantization.json). [GPTQ](content/llm/gptq.json) and [AWQ](content/llm/awq.json) compress model weights.

[Speculative decoding](content/llm/speculative-decoding.json) and [EAGLE](content/llm/eagle.json) accelerate token generation. [Self-consistency](content/llm/self-consistency.json) spends additional inference work to select an answer, while [constrained decoding](content/llm/constrained-decoding.json) applies an output grammar.

## Agent reading paths

Use the **Topic** selector to focus the Agent map and entry index. The prerequisite links connect techniques across topics and tracks. [Open the Agent map](https://chenxuh-autobot.github.io/llm-atlas/#/track/Agent)

| Topic | What to read |
| --- | --- |
| [Agent Fundamentals](https://chenxuh-autobot.github.io/llm-atlas/#/track/Agent/fundamentals) | Follow an action and its observation through the agent loop. See how ReAct and PAL use model output and how workflows define control flow. |
| [Planning and Feedback](https://chenxuh-autobot.github.io/llm-atlas/#/track/Agent/planning) | Decompose tasks, search alternative paths, revise an output with Self-Refine, and retain feedback across attempts with Reflexion. |
| [Memory and Retrieval](https://chenxuh-autobot.github.io/llm-atlas/#/track/Agent/memory) | Compare retrieved documents in RAG, experience memories in Generative Agents, storage tiers in MemGPT, and reusable programs in Voyager. |
| [Tools and Protocols](https://chenxuh-autobot.github.io/llm-atlas/#/track/Agent/tools) | Learn how models select tools, how applications validate and execute calls, and how MCP and Agent Skills expose reusable capabilities and procedures. |
| [Multi-Agent Systems](https://chenxuh-autobot.github.io/llm-atlas/#/track/Agent/multi-agent) | Trace role-based conversations in CAMEL and AutoGen, orchestration in Magentic-One, and cross-service tasks in A2A. |
| [Environments and Evaluation](https://chenxuh-autobot.github.io/llm-atlas/#/track/Agent/evaluation) | Compare answer accuracy, task success, and reliability across web, desktop, repository, and simulated user tasks. |

To follow a tool call end to end, start with [The Agent Loop](content/agent/agent-loop.json), then read [Structured Function Calling](content/agent/function-calling.json) and [MCP](content/agent/mcp.json). [WebArena](content/agent/webarena.json) and [τ-bench](content/agent/tau-bench.json) show how a benchmark can verify what changed in the environment and measure whether the system succeeds on repeated attempts.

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
| `date` | The month of the first cited release, formatted as YYYY-MM. For a preprint, use the month of its first version. |
| `title`, `subtitle`, `summary` | The topic name, a short subtitle, and a concise summary of how the method works or what it contributes. |
| `sections` | A `heading` and plain-text `body` for each section. An optional `formula` provides a formula or worked calculation and can include line breaks. |
| `prereqs` | IDs of existing entries to read first. Cross-track IDs are supported. Use an empty array for a starting point. |
| `sources` | The original paper or document `title`, its `url`, and a `locator` such as a section, figure, table, or page. Include a direct `pdf` link when available. |
| `model` | Optional. The specific model variant `name`, total parameters in billions as `parametersB`, a counting `note`, and the zero-based index `source` in the sources array. |

New entries automatically appear in their track map, milestones, and search. For the LLM or Agent topic filter, add the entry ID to its topic in [app.js](site/app.js). The overview uses the curated `overview` list in [graph.js](site/graph.js).

## Read the model timelines

The horizontal axis records when each paper first appeared. The vertical axis shows the reported total parameter count of a named model variant on a logarithmic scale. Each chart uses its own axis range. To inspect a variant, select a point or expand the data table for counts and sources. Each chart is downloadable as SVG.

Parameter count describes model size. To compare capabilities, consult the tasks, data, and evaluation settings. For mixture-of-experts models, read both the total count and the number of parameters active per token. Multimodal totals can include frozen vision and language components. The LLM timeline also labels the early Transformer translation model as an architectural precursor.

## License

Original code and study notes are under the [MIT License](LICENSE). Linked papers retain their respective licenses. The graph layout uses [Dagre 3.1.4](site/vendor/dagre/LICENSE), bundled with the site.
