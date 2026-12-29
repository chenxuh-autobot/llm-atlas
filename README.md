# Model Atlas

**An interactive map of foundation model research.** Start with a question, follow the ideas behind it and jump to the relevant section of the original paper.

**[Explore the live atlas](https://chenxuh-autobot.github.io/llm-atlas/)** · [Browse 272 entries](https://chenxuh-autobot.github.io/llm-atlas/entries/) · [Model timelines](https://chenxuh-autobot.github.io/llm-atlas/#/charts/LLM) · [Fork your own copy](https://github.com/chenxuh-autobot/llm-atlas/fork)

[![Tour of Model Atlas. Open the Transformer on the map, save the entry, locate its sources and filter the model timeline by developer.](docs/tour.gif)](https://chenxuh-autobot.github.io/llm-atlas/)

## Start with a question

| Question | Follow the ideas | See the releases |
| --- | --- | --- |
| Why did language models move beyond recurrence? | [LSTM → Transformer](https://chenxuh-autobot.github.io/llm-atlas/#/trace/lstm/transformer) · [Read the explanation](https://chenxuh-autobot.github.io/llm-atlas/llm/rnn-to-transformer/) | [LLM](https://chenxuh-autobot.github.io/llm-atlas/#/charts/LLM) |
| How can a model connect a picture to words? | [CLIP](https://chenxuh-autobot.github.io/llm-atlas/vlm/clip/) → [LLaVA](https://chenxuh-autobot.github.io/llm-atlas/vlm/llava/) | [VLM](https://chenxuh-autobot.github.io/llm-atlas/#/charts/VLM) |
| How does a robot turn instructions into actions? | [RT-1](https://chenxuh-autobot.github.io/llm-atlas/vla/rt1/) → [OpenVLA](https://chenxuh-autobot.github.io/llm-atlas/vla/openvla/) | [VLA](https://chenxuh-autobot.github.io/llm-atlas/#/charts/VLA) |
| Can a policy learn inside a simulated future? | [World Models](https://chenxuh-autobot.github.io/llm-atlas/wm/world-models/) → [Dreamer](https://chenxuh-autobot.github.io/llm-atlas/wm/dreamer/) | [World models](https://chenxuh-autobot.github.io/llm-atlas/#/charts/WM) |
| How does a model decide when to use a tool? | [ReAct](https://chenxuh-autobot.github.io/llm-atlas/agent/react/) → [Agent harness](https://chenxuh-autobot.github.io/llm-atlas/agent/agent-harness/) | [Agent frameworks](https://chenxuh-autobot.github.io/llm-atlas/#/charts/Agent) |

## Illustrated LLM notes · 中文图解

Each LLM entry opens with a Chinese visual explanation alongside the English summary. Follow the first diagram through the mechanism, then use the second to trace a worked example or a controlled comparison. Select either figure for a full-resolution SVG. Search in either language.

Explore [Recurrent Depth & Latent Reasoning · 循环深度与隐空间推理](https://chenxuh-autobot.github.io/llm-atlas/#/track/LLM/recurrent-depth). Start with Looped Transformer, then compare how Huginn and Mixture-of-Recursions spend extra computation before a prediction.

To create a searchable, single-file reader after running the build, use `python3 scripts/export-guides.py`. Open `dist/LLM-Atlas.html` in a browser. The diagrams, examples and English notes work offline. Links to papers need an internet connection.

## Use the atlas

- **Find a starting point.** Press `/` to search by concept or paper. Explore [prerequisites](https://chenxuh-autobot.github.io/llm-atlas/#/map), follow [milestones](https://chenxuh-autobot.github.io/llm-atlas/#/history) or open the [paper index](https://chenxuh-autobot.github.io/llm-atlas/#/papers).
- **Check the evidence.** Each note cites original sources. Model charts include documented parameter counts. Separate [OpenAI](https://chenxuh-autobot.github.io/llm-atlas/#/charts/LLM/openai), [Anthropic](https://chenxuh-autobot.github.io/llm-atlas/#/charts/LLM/anthropic) and [Gemini](https://chenxuh-autobot.github.io/llm-atlas/#/charts/LLM/gemini) charts use different measures. See the [reading guide](docs/reading-guide.md) for sources and limitations.
- **Keep a reading list.** The [Library](https://chenxuh-autobot.github.io/llm-atlas/#/library) stores bookmarks, notes and reading progress in this browser. No account is needed. Export Markdown before clearing site data.
- **Share an idea.** Copy an entry link or download a PNG card. Export a full graph as SVG or PNG, or use Print / PDF. Personal notes stay out of public cards.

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

## Contribute

[Report a correction](https://github.com/chenxuh-autobot/llm-atlas/issues/new/choose) or [add a sourced entry](CONTRIBUTING.md). A broken citation, an unclear prerequisite or a missing technical report makes a useful first contribution.

## License

Original code and study notes are under the [MIT License](LICENSE). Linked papers retain their respective licenses. The graph layout uses [Dagre 3.1.4](site/vendor/dagre/LICENSE), bundled with the site.
