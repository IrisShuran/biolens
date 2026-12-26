# BioLens · See biology in action

[中文](README.md) · **English**

**Start with the cell. See how life's processes connect.**

An interactive biology learning site in English and Chinese. Rotate models, change conditions, and observe processes to connect cell structures, membrane transport, genetic information, and energy conversion.

**[Explore BioLens](https://biolens-rouge.vercel.app/?lang=en)** · [Learning map](https://biolens-rouge.vercel.app/curriculum.html?lang=en)

<a href="https://biolens-rouge.vercel.app/?lang=en"><img src="docs/images/home-en.png" alt="BioLens English home page: a cell illustration and learning links against a dark background" width="1000"></a>

## Follow a question into a learning route

The home page connects five scenes: the cell, membranes, DNA, energy, and division. Continue down to follow a question through a learning route or open a unit directly from the lesson library. The learning map shows how structures connect to processes.

<img src="docs/images/learning-routes-en.png" alt="English learning routes and lesson library, including question-based routes, the DNA core experiment, and unit links" width="1000">

| What to explore | What you can do |
| --- | --- |
| [The cell](https://biolens-rouge.vercel.app/?lang=en#cell) | Rotate and select cell structures to explore how organelles work together |
| [Cell membranes](https://biolens-rouge.vercel.app/membrane.html?lang=en) and [passive transport](https://biolens-rouge.vercel.app/passive.html?lang=en) | Examine the phospholipid bilayer; compare concentration and carrier conditions to understand movement in both directions and dynamic equilibrium |
| [DNA replication](https://biolens-rouge.vercel.app/?lang=en#dna) | Explore the replication fork, base pairing, and synthesis direction; compare what happens when key enzymes stop working |
| [Mitochondria](https://biolens-rouge.vercel.app/?lang=en#mito) and [ATP synthesis](https://biolens-rouge.vercel.app/?lang=en#atp) | Connect membrane structure, proton gradients, and energy conversion |
| [Cell division](https://biolens-rouge.vercel.app/mitosis.html?lang=en) | Follow a timeline as chromosomes are distributed to two daughter cells |

## Change a condition. Observe the result.

**What if an enzyme stops working during DNA replication?** Start with the template and new strands, then compare normal replication with primase or ligase turned off. Rotate the replication fork, pause the process, and use the step-by-step explanations to interpret the changes you observe.

<img src="docs/images/dna-en.png" alt="English DNA replication lesson showing enzyme interventions, a 3D replication fork, playback controls, and a step-by-step explanation" width="1000">

The passive transport unit asks another question: do molecules keep moving at dynamic equilibrium? Its **predict → interact → observe → explain** sequence lets you revisit your initial prediction.

Switch between English and Chinese within the site. Shared links and internal navigation preserve your language choice. The bundled Mol* structure viewer's own toolbar uses English.

## Run locally

Use Node.js 22 or later and a recent version of Edge or Chrome. From the repository root, run:

```sh
node tools/preview.cjs 4188
```

Open <http://127.0.0.1:4188/>. Source files and assets are in `dist/`. No npm installation or API key is required. Use the local server to access the site; the 3D pages require WebGL support.

## Scientific scope and project notes

BioLens uses simplified teaching models for high-school biology and selected AP Biology topics. Particle counts, motion speeds, and structural proportions illustrate concepts; they are not biological measurements. Learning outcomes have not been evaluated in a formal study. BioLens is not a complete AP exam preparation course and is not endorsed by College Board.

The lesson library and learning map include four bilingual review labs. Open [water and hydrogen bonds](http://127.0.0.1:4188/review.html?topic=water&lang=en), [cell size](http://127.0.0.1:4188/review.html?topic=size&lang=en), [osmosis and water potential](http://127.0.0.1:4188/review.html?topic=osmosis&lang=en), or [the sodium–potassium pump](http://127.0.0.1:4188/review.html?topic=pump&lang=en) on the local server. Make a prediction, change the model, then check a written explanation against the key points. Answers stay on the current page. The osmosis graph uses illustrative data. The pump models one mechanism of active transport.

Planned topics such as transcription, translation, endocytosis, exocytosis and a dedicated cell-cycle unit do not yet have standalone lessons and are not counted as covered. See the [curriculum mapping draft](AP_MAPPING.md), [Chinese–English terminology guide](TERMINOLOGY_ZH_EN.md), and [translation review](TRANSLATION_REVIEW.md) for curriculum references and bilingual review notes.

<details>
<summary>Development and licensing</summary>

The entrant defined the learning questions, course routes, scientific boundaries, and acceptance criteria, and collaborated with OpenAI Codex, DeepSeek Harness, and Doubao on development, visual updates, and revisions. The website does not call language models at runtime, require student accounts, or collect student learning profiles.

Three.js, Mol*, and their licenses are included in `dist/vendor/`. The development-only Acorn parser has its license in `tools/acorn-LICENSE.txt`. No separate open-source license has been granted for the project's own code. Third-party components remain subject to their respective licenses.

</details>

Feedback is welcome through [Issues](https://github.com/IrisShuran/biolens/issues): which step helped you understand a process, and which step still felt unclear?
