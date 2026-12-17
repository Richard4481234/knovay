# Linearia: branding and preliminary name review (Milestone 2C)

## Decision and implementation

The owner chose **Linearia** as the name of Knovay's linear algebra laboratory (Milestone 2C brief, §1).

| Element | Value | Where |
|---|---|---|
| Product name | Linearia | `content/linear-algebra/lab.json` (`name`), `data/curation.json` (product), `tools/build.mjs` (Labs menu, footer) |
| Descriptive subtitle | An interactive linear algebra laboratory | `lab.json` (`subtitle`): hub eyebrow, hub page title, `alternateName` in structured data |
| Parent brand | Knovay | `lab.json` (`parent`): "An interactive linear algebra laboratory, from Knovay" |
| Tagline (suggested by the owner) | See what matrices do. Understand why they work. | `lab.json` (`tagline`): under the name on the hub; `description` in structured data |
| Colour | olive green `#5A7A0A` (`--kv-lin`), text `#4A6610`, dark mode `#B5D46A` | unchanged from 2B |
| Mark | the green rounded square with a sheared white parallelogram | unchanged from 2B (`PRODUCT_MARK` in `tools/build.mjs`) |
| Addresses | `/linear-algebra/` and every explorer URL | unchanged |

Page titles read "Matrix transformations: interactive explorer | Linearia | Knovay"; the explorer eyebrow reads
"Linearia, intermediate"; the hub's title is "Linearia: an interactive linear algebra laboratory | Knovay". Search
finds the lab for "linearia" and "linear algebra lab". The shared lab strip in the other four repositories is still
unchanged (it is a release-time change, see the 2B report).

No domain, trademark or social media account was registered or reserved.

## Preliminary name review

**This is a preliminary review, not a trademark clearance and not legal advice.** It distinguishes two kinds of
search, because they answer different questions.

### 1. Ordinary web searches (done, 11 December 2026)

Queries: "Linearia" with app, software and education; "Linearia trademark"; the .com, .org and .io names.

- **No product, website or organisation named exactly "Linearia" turned up.**
- Similar-sounding names in software: **Linear** (linear.app, project and issue tracking software) and
  **Linearity** (linearity.io, design and animation software with an education programme). These are the closest
  names in the same broad field (software, and in Linearity's case education pricing) and are the most relevant
  for any likelihood-of-confusion question.
- Third-party websites that copy trademark records (not the official registers) showed:
  - **LINARIA**, a United States registration (no. 3625824) in classes 9, 11 and 42 owned by a lighting company,
    shown as cancelled in 2019;
  - **LINARIA**, an Indian registration in class 25 (clothing);
  - **LINEARA**, a United States application in class 6 (metal gates and fences);
  - **LINEAR**, a pending United States application (serial 99643962), goods not shown in the search result.
- The plant genus *Linaria* (toadflax) dominates search results for the spelling "Linaria", one letter from
  "Linearia"; search engines may suggest it.
- Domain availability was **not** checked: this session cannot query domain registries, and registering domains was
  not authorised.

### 2. Official trademark register searches (not done)

No official register was searched: their search tools (USPTO Trademark Search, EUIPO eSearch plus, WIPO Global
Brand Database, UKIPO, CIPO) could not be queried from this session, and copies of records on third-party sites
can be incomplete or out of date. Before Linearia is adopted publicly, the owner (or an attorney) should search
those registers for:

- the exact mark LINEARIA, and close variants: LINEARIA, LINEARIUM, LINARIA, LINEARA, LINEARITY, LINEAR;
- in Nice classes **9** (downloadable software), **41** (education, providing online non-downloadable educational
  materials), and **42** (software as a service, providing temporary use of online software);
- in every country where Knovay is or will be offered (at least the United States).

The question to answer is whether an existing live mark in those classes is similar enough to Linearia to cause
confusion; Linear and Linearity are the names to look at most carefully.

## Recommendation

Use Linearia on the development branch (done), and complete the official register search above before the name
appears on knovay.com. If a conflict is found, the name lives in three source files, and URLs do not contain it,
so a change is small.
