# IEC 62443 Browser Toolkit

A locally hosted browser application for IEC 62443-oriented security assessment of factory automation and other
industrial control systems. It brings four assessment views into one project file:

- a **107-question control review** across the four IEC 62443 groups (General, Policies and Procedures, System,
  Component) with Yes / Partial / No / N/A answers and evidence notes;
- a **threat-profile SL-T estimator** (misuse, means, resources, knowledge, motivation);
- a **zone-and-conduit model** that compares target (SL-T) with achieved (SL-A) security levels;
- a **5×5 likelihood × impact risk register** with priority bands and a heat map;

plus a NIST CSF 2.0 crosswalk, a printable report, and JSON / CSV exports.

Everything runs in the browser. There is no backend, no analytics, and no third-party script, font or CDN. The
project lives in the browser's local storage and leaves the machine only when you export it.

## About this repository

This is a **re-implementation** of the toolkit described in the paper *A Reproducible Browser Toolkit for Factory
Automation ICS Security Evaluation and IEC 62443 Prioritization* (G. Balasubramanian). The original source code was
lost. This version was rebuilt in December 2026 from the method described in the paper; it is not the code that
produced the paper's figures.

What that means for the pilot data in [`pilot/assembly-line-2.project.json`](pilot/assembly-line-2.project.json):

- The scoring rules (maturity formula, SL gap, risk index and bands) follow the paper.
- The pilot project was **re-authored**. Its per-group Yes / Partial / No counts, its five zones and their SL values,
  and its four critical hazards match Tables I–III of the paper, so the published numbers recompute exactly.
- The individual question answers, evidence notes, zone threat profiles, and the six risk entries the paper does not
  itemize (four non-critical open hazards and two mitigated ones) are **new illustrative values**.
- The paper says the original compliance responses came from a generator with a fixed random seed. That generator
  was not recovered and is not used here; the answers are hand-authored.
- The question set is new: original wording that references IEC 62443 requirement identifiers. It may differ from
  the original instrument's wording and mapping.
- The paper's abstract reports a 47.4% "system-level control aggregate" without defining it. It equals the maturity
  of the General, Policies and Procedures, and System groups together (IEC 62443 Parts 1–3, 78 questions), and the
  toolkit reports it as **asset-owner scope**.

The pilot scenario is illustrative. It is not data from an on-site audit or from a live industrial network.

## Quick start

Requires Node.js 20.19+ (22 or 24 recommended).

```bash
npm ci
npm run dev        # http://localhost:5173
```

On the Dashboard, click **Load pilot project** to explore the Assembly Line 2 example, or start a new project.

### Run behind a local nginx (Docker)

```bash
docker build -t iec62443-browser-toolkit .
docker run --rm -p 8080:8080 iec62443-browser-toolkit     # http://localhost:8080
```

The image serves the static build from an unprivileged nginx with a Content-Security-Policy whose
`connect-src 'self'` stops the page from sending data to any other origin.

You can also host `dist/` (from `npm run build`) on any static web server inside an engineering network.

## Reproducing the paper's numbers

There are two independent implementations of the scoring:

```bash
python3 scripts/reproduce_results.py --check   # standalone Python, standard library only
npm run reproduce                              # the browser app's own scoring module
npm test                                       # unit tests plus tests that assert Tables I–III
```

Expected output:

```text
TABLE I  Checklist maturity by assessment group
  Group                         n  Yes  Partial  Maturity (%)
  General                       3    1        2          66.7
  Policies and Procedures      20    8        6          55.0
  System                       55   14       20          43.6
  Component                    29   11        9          53.4
  Overall                     107   34       37          49.1
  Asset-owner scope (Parts 1-3, n=78): 47.4%

TABLE II  Zone-level security target and achieved values
  Zone              SL-T  SL-A   Gap
  Enterprise           2     2     0
  Site Business        2     2     0
  DMZ                  3     2    +1
  Operations           3     2    +1
  Control              3     3     0
  Zones with positive gap: 2 of 5

TABLE III  Critical open hazards
  Hazard                                    L  I   R
  Vendor remote access jump server          4  5  20
  Engineering workstation USB exposure      4  4  16
  Unpatched PLC firmware                    3  5  15
  MES–OT integration                        3  5  15
  Hazards: 10 total, 8 open, 2 mitigated, 4 critical
```

CI runs all three on every push.

## Method

| Measure | Definition |
| --- | --- |
| Maturity | `M = (Y + 0.5 × P) / n × 100`, where `n` = Yes + Partial + No. N/A and unanswered questions are excluded. Computed per group and overall. |
| Asset-owner scope | The same formula over the General, Policies and Procedures, and System groups (Parts 1–3). |
| SL gap | `gap = SL-T − SL-A` per zone. Positive means the zone is below target. |
| Risk index | `R = L × I`, with L and I rated 1–5. Critical 15–25, High 8–14, Medium 4–7, Low 1–3. |

**SL-T estimator rule.** Casual or coincidental misuse suggests SL 1 (no credible threat suggests SL 0). For
intentional misuse, each capability maps to the lowest SL whose IEC 62443 definition covers it:

| Capability | SL 2 | SL 3 | SL 4 |
| --- | --- | --- | --- |
| Means | simple | sophisticated | |
| Resources | low | moderate | extended |
| Knowledge | generic | IACS-specific | |
| Motivation | low | moderate | high |

The suggestion is the highest of these, so the strongest adversary capability is covered. It is decision support
for the IEC 62443-3-2 risk assessment and does not establish SL-A.

**Interpretation limits.** A zero SL gap means the recorded values match, not that every requirement for the level
is met. SL-A values are assessor inputs that must be substantiated through configuration review and testing. The
risk index is an ordinal ranking aid, not a probability or loss estimate. The CSF crosswalk is a navigation aid, not
a claim that the frameworks are equivalent.

## Question set

```text
data/iec62443_question_matrix.csv  →  scripts/extract_questions.py  →  src/data/questions.json
```

The matrix has one row per question: `id`, `group`, `part`, `reference` (for example `SR 5.1`, `CR 3.4`, `ZCR 3`),
`topic`, `csf` (semicolon-separated NIST CSF 2.0 categories) and `question`. The extraction script validates the
matrix and writes the JSON with a SHA-256 of the source, which the report prints. Run `npm run extract` after
editing the matrix; CI fails if the JSON is out of date.

| Group | Parts | Questions |
| --- | --- | --- |
| General | 62443-1-1 | 3 |
| Policies and Procedures | 62443-2-1, 2-3, 2-4 | 20 |
| System | 62443-3-2 (ZCR 1, 3, 5, 6), 62443-3-3 (all 51 SRs) | 55 |
| Component | 62443-4-1 (8 practices), 62443-4-2 (21 component requirements) | 29 |

The question wording is original. It paraphrases requirement topics and does not reproduce IEC or ISA text. The
IEC 62443 standards are copyrighted; obtain them from IEC or ISA. The questions are an assessment subset, not a
complete conformity checklist.

## Project file

A project is a single JSON document (`format: "iec62443-toolkit-project"`, `version: 1`) containing `meta`,
`responses` keyed by question ID, `zones` (with optional `threatProfile`), and `risks`. Import validates the
structure, SL ranges, rating ranges and zone references. See the pilot file for a complete example.

## Limitations

- An assessment aid, not a conformity assessment or certification tool.
- Security levels are recorded as single values per zone, not as the seven-element FR vectors used in IEC 62443-3-3.
- Conduits are free text; firewall rules and traffic are not inspected.
- No scanning, PLC emulation, telemetry or other connection to industrial equipment.
- Following the paper, the pilot places PLCs in a "Control (L2)" zone and does not model Purdue Levels 1 and 0
  separately.
- Deployment security, workstation hardening, access control and backup of exported files are the responsibility of
  the deploying organization.

## Repository layout

```text
data/       question matrix (source of the question set)
pilot/      Assembly Line 2 pilot project
scripts/    question extraction, Python and TypeScript result reproduction
src/lib/    scoring, SL-T estimator, project validation, exports, CSF crosswalk
src/pages/  dashboard, compliance, SL estimator, zones, risks, mapping, report
tests/      unit tests and pilot-versus-paper tests
```

## License

MIT. See [LICENSE](LICENSE). Citation metadata is in [CITATION.cff](CITATION.cff).
