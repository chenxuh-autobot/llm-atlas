# Model Atlas

An open-source study guide to language models, vision-language models, vision-language-action models, and agents. Follow prerequisites through the knowledge map or read milestones in release order. Each entry explains the concept and points to relevant sections of original papers or official specifications.

[Knowledge Map](https://chenxuh-autobot.github.io/llm-atlas/) · [Milestones](https://chenxuh-autobot.github.io/llm-atlas/#/history) · [LLM Timeline](https://chenxuh-autobot.github.io/llm-atlas/#/charts/LLM) · [VLM Timeline](https://chenxuh-autobot.github.io/llm-atlas/#/charts/VLM) · [VLA Timeline](https://chenxuh-autobot.github.io/llm-atlas/#/charts/VLA) · [Fork this repository](https://github.com/chenxuh-autobot/llm-atlas/fork)

![Model Atlas knowledge map and entry index](docs/atlas-preview.png)

## Where to start

| Track | Guiding question | Reading path |
| --- | --- | --- |
| LLM | How does a token read its context? How can multiple experts take the place of one feed-forward network? | [Transformer](content/llm/transformer.json) → [Position-Wise Feed-Forward Network](content/llm/ffn.json) → [Switch Transformer](content/llm/switch.json) |
| VLM | How does information in an image become evidence for a language model? | [Vision Transformer](content/vlm/vit.json) → [CLIP](content/vlm/clip.json) → [BLIP-2](content/vlm/blip2.json) → [LLaVA](content/vlm/llava.json) |
| VLA | How does a robot turn a camera observation and an instruction into an action? | [RT-1](content/vla/rt1.json) → [RT-2](content/vla/rt2.json) → [OpenVLA](content/vla/openvla.json) |
| Agent | How does a language model use tools and observations to complete a task? | [The Agent Loop](content/agent/agent-loop.json) → [ReAct](content/agent/react.json) → [Reflexion](content/agent/reflexion.json) |

The overview shows selected entries. Solid arrows represent direct prerequisites, and dashed arrows span intermediate entries. Select **All Links** to reveal shortcut connections. Hover over a node or use Tab to highlight its connections. Drag the map to pan or select **Fit Map** to see the full graph. Each track shows all of its entries, and entry pages list related topics across tracks.

The LLM track draws on version 19 of *A Survey of Large Language Models* by Zhao et al. Figure 2 traces four stages of language modeling. Sections 4–7 cover pretraining, adaptation, utilization, and evaluation. Entries across all four tracks link to their primary sources. [Survey PDF](https://arxiv.org/pdf/2303.18223v19)

## LLM reading paths

Use the **Topic** selector on the LLM map to browse a smaller graph and index. Entry pages link to prerequisites across topics. [Open the LLM map](https://chenxuh-autobot.github.io/llm-atlas/#/track/LLM)

| Topic | What to read |
| --- | --- |
| [Basic Concepts](https://chenxuh-autobot.github.io/llm-atlas/#/track/LLM/basics) | Tokenization, attention, next-token prediction, [sampling](content/llm/decoding.json), the [KV cache](content/llm/kv-cache.json), [chain-of-thought prompting](content/llm/cot.json), and evaluation. |
| [Model Architecture](https://chenxuh-autobot.github.io/llm-atlas/#/track/LLM/architecture) | Recurrent and encoder–decoder models, Transformers, and sparse experts. See [Mamba](content/llm/mamba.json) for selective state spaces and [DeepSeek-V3](content/llm/deepseek-v3.json) for multi-token prediction. |
| [Pretraining](https://chenxuh-autobot.github.io/llm-atlas/#/track/LLM/pretraining) | Data quality, [AdamW](content/llm/adamw.json), [learning-rate schedules](content/llm/learning-rate-schedules.json), [mixed precision](content/llm/mixed-precision.json), and [pipeline parallelism](content/llm/pipeline-parallelism.json). |
| [Mid-Training](https://chenxuh-autobot.github.io/llm-atlas/#/track/LLM/mid-training) | [Targeted training curricula](content/llm/mid-training.json) and [context extension with YaRN](content/llm/yarn.json). See [OLMo 2](content/llm/olmo2-mid-training.json) and [GLM-5](content/llm/glm-5-mid-training.json) for concrete recipes. |
| [Post-Training](https://chenxuh-autobot.github.io/llm-atlas/#/track/LLM/post-training) | Instruction tuning, preference optimization, and distillation. Compare [PPO](content/llm/ppo.json), [STaR](content/llm/star.json), and [process supervision](content/llm/process-supervision.json). |
| [Model Inference](https://chenxuh-autobot.github.io/llm-atlas/#/track/LLM/inference) | [Prefill and decode](content/llm/prefill-decode.json), scheduling, cache reuse, quantization, speculative execution, output constraints, and reasoning strategies. |

### Follow a token through an LLM

Start with the [embedding and LM head](content/llm/lm-head.json), then read [scaled attention](content/llm/attention.json), [causal masks](content/llm/attention-masks.json), and [residual stream and normalization](content/llm/transformer-normalization.json). The [autoregressive modeling entry](content/llm/causal-lm.json) works through target shifting and cross-entropy. [Sampling](content/llm/decoding.json) and the [KV cache](content/llm/kv-cache.json) cover inference.

To see how the training signal changes after pretraining, compare [supervised fine-tuning](content/llm/sft.json), [DPO](content/llm/dpo.json), [RL with verifiable rewards](content/llm/rlvr.json), and [on-policy distillation](content/llm/on-policy-distillation.json). [Pass@k](content/llm/pass-at-k.json) explains how to interpret scores from multiple sampled attempts.

### Follow a request through model inference

Start with [prefill, decode, and serving latency](content/llm/prefill-decode.json). Compare [continuous batching](content/llm/continuous-batching.json), [chunked prefill](content/llm/chunked-prefill.json), and [disaggregation](content/llm/disaggregated-serving.json) to see how a server schedules a request alongside others.

For memory and reuse, read [PagedAttention](content/llm/pagedattention.json), [prefix caching](content/llm/prefix-caching.json), and [KV-cache quantization](content/llm/kv-cache-quantization.json). [GPTQ](content/llm/gptq.json) and [AWQ](content/llm/awq.json) compress model weights.

[Speculative decoding](content/llm/speculative-decoding.json) and [EAGLE](content/llm/eagle.json) accelerate token generation. [Self-consistency](content/llm/self-consistency.json) spends additional inference work to select an answer, while [constrained decoding](content/llm/constrained-decoding.json) applies an output grammar.

For reasoning, compare [worked CoT examples](content/llm/cot.json) with [zero-shot CoT](content/llm/zero-shot-cot.json). [Plan-and-Solve](content/llm/plan-and-solve.json) prompts the model to outline a solution. [Tree of Thoughts](content/llm/tree-of-thoughts.json) searches several partial solutions, while [Self-Refine](content/llm/self-refine.json) revises a draft using the model’s own feedback. [DeepSeek-R1](content/llm/deepseek-r1.json) covers how post-training can improve reasoning performance.

## VLM reading paths

Use the **Topic** selector to filter the map and index together. Arrows show suggested prerequisites. The Milestones page gives publication order. [Open the VLM map](https://chenxuh-autobot.github.io/llm-atlas/#/track/VLM)

| Topic | What to read |
| --- | --- |
| [Visual Foundations](https://chenxuh-autobot.github.io/llm-atlas/#/track/VLM/basics) | Captioning, visual question answering, detector regions, patch features, and phrase grounding. |
| [Image–Text Alignment and Pretraining](https://chenxuh-autobot.github.io/llm-atlas/#/track/VLM/alignment) | Joint encoders, contrastive learning, sigmoid pair losses, caption filtering, and data selection. |
| [Model Architecture and Fusion](https://chenxuh-autobot.github.io/llm-atlas/#/track/VLM/architecture) | Cross-attention, query resampling, multimodal prefixes, discrete image codes, and multi-layer feature injection. |
| [Instruction Tuning and Reasoning](https://chenxuh-autobot.github.io/llm-atlas/#/track/VLM/post-training) | Image-grounded dialogue, instruction supervision, preference rewards, evidence localization, and stepwise rewards. |
| [Visual Inference](https://chenxuh-autobot.github.io/llm-atlas/#/track/VLM/inference) | Image tiling, visual-token pruning, variable resolution, long video context, and document decoding. |
| [Evaluation and Reliability](https://chenxuh-autobot.github.io/llm-atlas/#/track/VLM/evaluation) | Dataset shortcuts, scene text, documents, charts, object hallucination, and multidisciplinary reasoning. |

### Follow an image through a model

Start with [Vision Transformer patches](content/vlm/vit.json), then compare [CLIP](content/vlm/clip.json) and [SigLIP](content/vlm/siglip.json) to see how image features align with text. [Flamingo](content/vlm/flamingo.json) reads vision features through cross-attention, [BLIP-2](content/vlm/blip2.json) learns queries to compress them, and [LLaVA](content/vlm/llava.json) projects them into the language model and trains for visual dialogue.

Compare [InternVL 1.5](content/vlm/internvl-1-5.json) and [Qwen2-VL](content/vlm/qwen2-vl.json) for high-resolution input, then [LLaVA-OneVision](content/vlm/llava-onevision.json) for a token budget that includes video. [DocVQA](content/vlm/docvqa.json), [ChartQA](content/vlm/chartqa.json), and [POPE](content/vlm/pope.json) test different failures in reading, evidence selection, and grounding.

[Visual CoT](content/vlm/visual-cot.json) extends the [LLM reasoning path](content/llm/cot.json) by selecting an image region before answering. [RT-2](content/vla/rt2.json) and [π0](content/vla/pi0.json) continue from visual understanding to robot actions.

## Agent reading paths

Use the **Topic** selector to focus the Agent map and entry index. The prerequisite links connect techniques across topics and tracks. [Open the Agent map](https://chenxuh-autobot.github.io/llm-atlas/#/track/Agent)

| Topic | What to read |
| --- | --- |
| [Agent Fundamentals](https://chenxuh-autobot.github.io/llm-atlas/#/track/Agent/fundamentals) | Follow an action and its observation through the agent loop. See how PAL delegates computation and how workflows define control flow. |
| [Reasoning, Planning, and Feedback](https://chenxuh-autobot.github.io/llm-atlas/#/track/Agent/planning) | Choose feasible actions, search over possible outcomes, replan when execution stalls, and learn from tool interactions. |
| [Memory and Retrieval](https://chenxuh-autobot.github.io/llm-atlas/#/track/Agent/memory) | Compare retrieved documents in RAG, experience memories in Generative Agents, storage tiers in MemGPT, and reusable programs in Voyager. |
| [Tools and Protocols](https://chenxuh-autobot.github.io/llm-atlas/#/track/Agent/tools) | Learn how models select tools, how applications validate and execute calls, and how MCP and Agent Skills expose reusable capabilities and procedures. |
| [Harness and Runtime](https://chenxuh-autobot.github.io/llm-atlas/#/track/Agent/harness) | Follow the software that runs the model–tool loop, manages context and checkpoints, enforces execution limits, and records runs for evaluation. |
| [Multi-Agent Systems](https://chenxuh-autobot.github.io/llm-atlas/#/track/Agent/multi-agent) | Trace role-based conversations in CAMEL and AutoGen, orchestration in Magentic-One, and cross-service tasks in A2A. |
| [Environments and Evaluation](https://chenxuh-autobot.github.io/llm-atlas/#/track/Agent/evaluation) | Compare answer accuracy, task success, and reliability across web, desktop, repository, and simulated user tasks. |

To follow a tool call end to end, start with [The Agent Loop](content/agent/agent-loop.json), then read [Structured Function Calling](content/agent/function-calling.json) and [MCP](content/agent/mcp.json). [WebArena](content/agent/webarena.json) and [τ-bench](content/agent/tau-bench.json) show how a benchmark can verify what changed in the environment and measure whether the system succeeds on repeated attempts.

### From model reasoning to agent decisions

[Chain-of-Thought Prompting](content/llm/cot.json) elicits steps toward an answer. In [ReAct](content/agent/react.json), a reasoning step identifies what to do next, a tool executes the action, and the returned observation informs the next decision.

[SayCan](content/agent/saycan.json) scores which actions are feasible in the current state. [LLM+P](content/agent/llm-plus-p.json) searches for a sequence using explicit action rules. [RAP](content/agent/rap.json) explores predicted states, and [LATS](content/agent/lats.json) uses observed outcomes from environment interactions.

[ADaPT](content/agent/adapt.json) decomposes a task when execution stalls. [CRITIC](content/agent/critic.json) uses tool results to check a draft, and [Reflexion](content/agent/reflexion.json) stores lessons for later attempts. [WebDancer](content/agent/webdancer.json) uses complete browsing trajectories for post-training.

### Follow an agent run through its harness

Start with [The Agent Loop](content/agent/agent-loop.json) and [Agent Harness](content/agent/agent-harness.json). [Structured Function Calling](content/agent/function-calling.json) describes the model’s tool-call proposal, and [Sandboxes and Tool Approvals](content/agent/sandbox-and-approvals.json) explains how the runtime controls execution. [MCP](content/agent/mcp.json) supplies a protocol for connecting tools and context, while [Agent Skills](content/agent/agent-skills.json) supply reusable procedures.

[Context Engineering](content/agent/context-engineering.json) and [Context Compaction](content/agent/context-compaction.json) cover what fits in the next model call. [Durable Execution](content/agent/durable-agent-execution.json) covers how a failed or paused run resumes. [Long-Running Agent Harnesses](content/agent/long-running-agents.json) brings those concerns together through verified increments and handoff records. [Managed Agent Runtime](content/agent/managed-agent-runtime.json) shows how one production design separates the session, loop, and execution environment.

[Agent Tracing](content/agent/agent-tracing.json) reconstructs what happened during a run. An [evaluation harness](content/agent/eval-harness.json) sets up comparable trials and grades outcomes. [Harness Engineering](content/agent/harness-engineering.json) uses that feedback to improve the tools, the context, and the environment in which the agent works.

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

Detail pages link each cited document once and open its PDF directly when available. Supply the document’s full title and keep reading locators in the source record. `content/citation-titles.json` holds verified titles for sources used across the atlas, including model timeline links. Explicitly cited versions retain their version and reading locator.

New entries automatically appear in their track map, milestones, and search. For the LLM, VLM, or Agent topic filter, add the entry ID to its topic in [app.js](site/app.js). The overview uses the curated `overview` list in [graph.js](site/graph.js).

## Read the model timelines

Each track has a separate chart. Follow the timeline from oldest to newest. Models branch from their release year, with busy years split into quarters. Each release shows its developer's mark, exact model variant, and total parameter count. The parameter bars share a logarithmic scale from 10 million to 10 trillion. Filter by developer, year, or model name. Select a model to open its sources and available technical report. The chart and expandable data table use the same filters, and the current plot downloads as an SVG with embedded marks. The LLM chart highlights representative releases from each developer.

The timeline uses the publicly documented release, paper, or checkpoint date identified on each record. The detail page identifies the source for the total parameter count and includes active parameters for sparse models when available. The catalog requires a sourced total for every plotted model. General-purpose multimodal models can appear in both the LLM and VLM charts. The LLM chart includes the original Transformer as an architectural precursor. Developer marks are listed in the [image credits](site/timeline-logos/CREDITS.md).

The [timeline catalog](content/timelines) groups variant records by developer and model family. Each release has an `organization`, `family`, `date`, `dateBasis`, source `url`, and a list of `models`. Each variant has a `name` and `parametersB` in billions. Add `representative: true` to include a variant in the curated LLM chart. Add `activeB`, `sizeUrl`, `report`, `pdf`, or a knowledge `entry` ID when available. A variant can specify `tracks` when it fits more than one chart.

VLA records show the reported model or checkpoint size. Set `parameterScope` when the source reports policy parameters and the model uses separately pretrained encoders, as in Octo and RDT.

The VLM timeline starts with CLIP as a contrastive precursor. When a model name refers to its language backbone, the record identifies the full vision-language checkpoint and its parameter source.

The [Gemini Model Timeline](https://chenxuh-autobot.github.io/llm-atlas/#/charts/LLM/gemini) plots release dates and style-controlled overall Text Arena ratings from the [November 22, 2026 snapshot](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset/blob/64c90b10290ee75663109b4d4e5cecea5b1c0fed/text_style_control/latest-00000-of-00001.parquet) (Arena Intelligence, CC BY 4.0). Ratings summarize pairwise human preferences on text responses. The table identifies the tested models and preserves original sources for releases without ratings. See the [Gemini release history](https://chenxuh-autobot.github.io/llm-atlas/#/entry/gemini) for the full reading guide.

The LLM timeline also links to separate [OpenAI](https://chenxuh-autobot.github.io/llm-atlas/#/charts/LLM/openai) and [Anthropic](https://chenxuh-autobot.github.io/llm-atlas/#/charts/LLM/anthropic) pretraining loss charts. Their data and dates come from [OpenAI's published chart](https://openai.com/index/perplexity-and-intelligence/) and [Anthropic's Figure 1](https://www.anthropic.com/research/measuring-capabilities-pacing-frontier). Each lab measures loss on its own codebase, with a separate scale. Released and unreleased checkpoints are marked separately.

## License

Original code and study notes are under the [MIT License](LICENSE). Linked papers retain their respective licenses. The graph layout uses [Dagre 3.1.4](site/vendor/dagre/LICENSE), bundled with the site.
