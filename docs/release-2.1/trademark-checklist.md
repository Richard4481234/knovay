# Name review checklist: "Linearia" before public release

**Status: not done.** Only ordinary web searches have been made (`docs/m2c/branding.md`), and **web searches are not
trademark clearance**. This checklist is for the owner, or a trademark attorney, to search the official registers.
It is not legal advice. Nothing has been registered or reserved, and nothing should be until the owner decides.

If the review is not finished before publication, the lab can be released as **"Knovay Linear Algebra Lab"**
(section 5): one command, no URL changes.

## 1. Where to search (official registers, not copies)

| Register | What it covers | Notes |
|---|---|---|
| USPTO Trademark Search (tmsearch.uspto.gov) | United States federal applications and registrations | search live **and** dead records; read the goods and services of every hit |
| Texas Secretary of State trademark records | Texas state registrations | state marks are not in the federal database |
| WIPO Global Brand Database | international registrations (Madrid system) and many national registers | good for a first worldwide pass |
| EUIPO eSearch plus, or TMview | European Union marks, and national registers through TMview | only if the site is promoted in Europe |
| UK IPO trade mark search | United Kingdom | same |

## 2. Which goods and services (Nice classes)

| Class | Why it matters for Linearia |
|---|---|
| 9 | downloadable or installable software, educational software |
| 41 | education and teaching services, online courses, educational content |
| 42 | software as a service, websites providing non-downloadable software |
| 16 | printed teaching materials (worksheets), if any are ever printed or sold |

A hit in an unrelated class (lighting, cosmetics) matters less than a similar name in classes 9, 41 or 42.

## 3. Which names: similar, not only identical

Search each of these, as words and with the wildcard the register supports (for example `linear*`), and read the
results for marks that **look, sound or mean** the same:

- Exact: LINEARIA
- Spelling and sound: LINARIA, LINEARA, LINEAREA, LINERIA, LINIARIA, LINEA, LINEARIS, LYNEARIA
- Parts and splits: LINEAR IA, LINEAR-IA, LINEAR AI, LINEARAI, LINEA RIA
- Same idea: LINEARITY, LINEAR (software), LINEAR LAB, LINEAR ALGEBRA LAB, MATRIXLAB, MATLAB-like names
- Design marks: images of a parallelogram or sheared square in classes 9, 41, 42 (the lab's icon)

The 2C web search already found software names **Linear** (linear.app) and **Linearity** (linearity.io) and a
dead registration **LINARIA** (lighting). Each needs a look on the official register.

## 4. Beyond the registers (common-law use)

Unregistered names can also give rights in the United States. Check, and note the date and what was found:

- App stores (Apple, Google, Microsoft) for educational apps named Linearia or similar
- Domain names and active websites: linearia.com, .org, .io, .app, .edu sites
- GitHub, npm and PyPI project names
- Company and nonprofit registries (Texas, Delaware, the state of any company that turns up)
- Education product directories and course platforms (Coursera, edX, Khan Academy, Brilliant)
- Social media handles (look only; do not create accounts)

## 5. If the review is not finished: the descriptive name

`tools/rename-lab.mjs` changes the public name in the lab's data, the product entry, the shared strip and the five lab
switchers; every URL (`/linear-algebra/` and each explorer) stays the same.

```sh
cd knovay
node tools/rename-lab.mjs --name "Knovay Linear Algebra Lab" --menu "Linear Algebra Lab" --short "Lin. Algebra" --sentence "the Knovay Linear Algebra Lab"
node tools/build.mjs && npm run nav:sync && npm run nav:check && npm test && npx playwright test
```

Tried on 12 December 2026 in a separate copy of all five repositories (nothing committed): 8 source files changed,
the build and `nav:sync` succeeded, 185 lab pages and 5 switchers consistent, 170 of 170 unit tests and the hub and
menu browser tests passed, and no public page in knovay or the labs still showed "Linearia". In menus the lab is then
"Linear Algebra Lab", on phones in the strip "Lin. Algebra"; the hub title is "Knovay Linear Algebra Lab". To go back to
Linearia once it is cleared, revert the commit that made the switch in each repository and run `nav:sync` again.

## 6. Record of the review

| Date | Register or place | Searched for | Classes | Relevant results | By |
|---|---|---|---|---|---|
| | | | | | |

Decision: ☐ use Linearia  ☐ use "Knovay Linear Algebra Lab"  ☐ ask a trademark attorney first
