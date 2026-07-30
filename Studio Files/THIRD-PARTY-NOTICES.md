# Third-Party Notices

Mermaid Studio ships as a **single self-contained HTML file**. The build
(`scripts/build.mjs`) inlines third-party JavaScript and base64-encoded WOFF2
font binaries directly into `Mermaid Studio.html`. Redistributing that file is
therefore a redistribution of the software and fonts listed below, and their
license notices must travel with it.

Everything here was read from the actual packages installed in `node_modules`
at the versions pinned by `package-lock.json` — the version numbers, license
identifiers, and copyright holders below are transcribed from those packages,
not inferred from their names.

**Mermaid Studio's own code** is MIT licensed — see [`LICENSE`](LICENSE).

---

## What is in which build

| Component group | Full build (`Mermaid Studio.html`) | Lite build (`lite/Mermaid Studio (Lite).html`) |
| :--- | :---: | :---: |
| Mermaid 11 and its dependency tree | bundled | **not bundled** |
| CodeMirror 6 and its dependency tree | bundled | **not bundled** |
| Inter / IBM Plex Sans / Source Sans 3 variable fonts | bundled (inlined WOFF2) | **not bundled** (system font stack) |

The lite build contains no third-party code or fonts at all. It is
Mermaid Studio's own MIT-licensed source only, and needs no notices beyond
[`LICENSE`](LICENSE). Everything in the rest of this document applies to the
full build.

The inventory below was derived from an esbuild metafile of the real production
bundle, so it lists the packages that actually contribute bytes to the shipped
artifact — not merely everything present in `node_modules`.

---

## 1. Direct dependencies

| Package | Version | License | Copyright holder |
| :--- | :--- | :--- | :--- |
| `mermaid` | 11.16.0 | MIT | Copyright (c) 2014 - 2022 Knut Sveidqvist |
| `@codemirror/commands` | 6.10.4 | MIT | Copyright (C) 2018-2021 by Marijn Haverbeke and others |
| `@codemirror/language` | 6.12.4 | MIT | Copyright (C) 2018-2021 by Marijn Haverbeke and others |
| `@codemirror/state` | 6.7.1 | MIT | Copyright (C) 2018-2021 by Marijn Haverbeke and others |
| `@codemirror/view` | 6.43.6 | MIT | Copyright (C) 2018-2021 by Marijn Haverbeke and others |
| `@lezer/highlight` | 1.2.3 | MIT | Copyright (C) 2018 by Marijn Haverbeke and others |
| `@fontsource-variable/inter` | 5.3.0 | SIL OFL 1.1 | Copyright 2016 The Inter Project Authors |
| `@fontsource-variable/ibm-plex-sans` | 5.3.0 | SIL OFL 1.1 | Copyright 2019 IBM Corp. |
| `@fontsource-variable/source-sans-3` | 5.3.0 | SIL OFL 1.1 | Google Inc. (the only attribution line present in the shipped `LICENSE`) |

`esbuild` is a build-time-only dependency (MIT, Evan Wallace). No esbuild code
is present in the shipped artifact, so it is listed here for completeness only.

### Local workspace server only

These open-source packages power attached-file text extraction when Studio is
started with the local launcher. They are **not** bundled into the standalone
`Mermaid Studio.html` artifact.

| Package | Version | License | Purpose |
| :--- | :--- | :--- | :--- |
| `jszip` | 3.10.1 | MIT or GPL-3.0-or-later | Read modern Office and OpenDocument containers |
| `mammoth` | 1.12.0 | BSD-2-Clause | Extract raw text from Word `.docx` files |
| `pdfjs-dist` | 6.2.108 | Apache-2.0 | Extract page text from PDF files |

## 2. Transitively bundled inside Mermaid

The lite build's README notes that Mermaid drags in dagre, cytoscape, KaTeX, and
DOMPurify. That is correct, and the full list of what actually lands in the
artifact is below.

### MIT

| Package | Version | Copyright holder |
| :--- | :--- | :--- |
| `@mermaid-js/parser` | 1.2.0 | Copyright (c) 2023 Yokozuna59 |
| `cytoscape` | 3.34.0 | Copyright (c) 2016-2026, The Cytoscape Consortium |
| `cytoscape-fcose` | 2.2.0 | Copyright (c) 2018 - present, iVis-at-Bilkent |
| `cytoscape-cose-bilkent` | 4.1.0 | Copyright (c) 2016-2018, The Cytoscape Consortium |
| `cose-base` | 1.0.3 | Copyright (c) 2019 - present, iVis@Bilkent |
| `layout-base` | 1.0.2 | Copyright (c) 2019 iVis@Bilkent |
| `katex` | 0.16.47 | Copyright (c) 2013-2020 Khan Academy and other contributors |
| `dagre-d3-es` | 7.0.14 | Copyright (c) 2022-2024 Thibaut Lassalle, David Newell, Alois Klink, Sidharth Vinod and dagre-es contributors; original dagre / dagre-d3 / graphlib Copyright (c) 2012-2014 Chris Pettitt |
| `roughjs` | 4.6.6 | Copyright (c) 2019 Preet Shihn |
| `hachure-fill` | 0.5.2 | Preet Shihn — pre-bundled inside the `roughjs` distribution |
| `path-data-parser` | 0.1.0 | Preet Shihn — pre-bundled inside the `roughjs` distribution |
| `points-on-curve` | 0.2.0 | Preet Shihn — pre-bundled inside the `roughjs` distribution |
| `points-on-path` | 0.2.1 | Copyright (c) 2020 Preet — pre-bundled inside the `roughjs` distribution |
| `@upsetjs/venn.js` | 2.0.0 | Copyright (c) 2013 Ben Frederickson; Copyright (c) 2021 Samuel Gratzl |
| `marked` | 16.4.2 | Copyright (c) 2018+, MarkedJS; Copyright (c) 2011-2018, Christopher Jeffrey |
| `lodash-es` | 4.18.1 | Copyright OpenJS Foundation and other contributors; based on Underscore.js, copyright Jeremy Ashkenas, DocumentCloud and Investigative Reporters & Editors |
| `es-toolkit` | 1.49.0 | Copyright (c) 2024 Viva Republica, Inc. |
| `dayjs` | 1.11.21 | Copyright (c) 2018-present, iamkun |
| `khroma` | 2.1.0 | Copyright (c) 2019-present Fabio Spampinato, Andrew Maney |
| `stylis` | 4.4.0 | Copyright (c) 2016-present Sultan Tarimo |
| `@iconify/utils` | 3.1.4 | Copyright (c) 2021-PRESENT Vjacheslav Trushkin |
| `@braintree/sanitize-url` | 7.1.2 | Copyright (c) 2017 Braintree |
| `ts-dedent` | 2.3.0 | Copyright (c) 2018 Tamino Martinius |
| `uuid` | 14.0.1 | Copyright (c) 2010-2020 Robert Kieffer and other contributors |

### ISC — the D3 family

All of the following are ISC licensed, **Copyright Mike Bostock** (the notice
text is identical across the family; `d3-shape` reads
"Copyright 2010-2022 Mike Bostock"):

`d3` 7.9.0, `d3-array`, `d3-axis`, `d3-brush`, `d3-chord`, `d3-color` 3.1.0,
`d3-contour`, `d3-delaunay`, `d3-dispatch`, `d3-drag`, `d3-dsv`, `d3-fetch`,
`d3-force`, `d3-format`, `d3-geo`, `d3-hierarchy`, `d3-interpolate`, `d3-path`,
`d3-polygon`, `d3-quadtree`, `d3-random`, `d3-scale`, `d3-scale-chromatic`,
`d3-selection` 3.0.0, `d3-shape` 3.2.0, `d3-time`, `d3-time-format`,
`d3-timer`, `d3-transition` 3.0.1, `d3-zoom`.

Also ISC: `internmap` 2.0.3 (Mike Bostock).

### BSD-3-Clause

| Package | Version | Copyright holder |
| :--- | :--- | :--- |
| `d3-sankey` | 0.12.3 | Copyright 2015, Mike Bostock |
| `d3-ease` | 3.0.1 | Copyright 2010-2021 Mike Bostock; Copyright 2001 Robert Penner |

### MPL-2.0 OR Apache-2.0 (dual licensed)

| Package | Version | Copyright holder |
| :--- | :--- | :--- |
| `dompurify` | 3.4.12 | Dr.-Ing. Mario Heiderich, Cure53 |

DOMPurify is distributed under **either** the Mozilla Public License 2.0 **or**
the Apache License 2.0, at the recipient's option. The package ships both texts
(`LICENSE` = Apache-2.0, `LICENSE-MPL` = MPL-2.0). Mermaid Studio redistributes
it unmodified; recipients may elect either license. Full texts:
<https://www.apache.org/licenses/LICENSE-2.0> and
<https://www.mozilla.org/en-US/MPL/2.0/>. Because DOMPurify is included
unmodified, the MPL-2.0 source-availability obligation is satisfied by its
public repository at <https://github.com/cure53/DOMPurify>.

## 3. Transitively bundled inside CodeMirror

All MIT, **Copyright (C) by Marijn Haverbeke and others**:

| Package | Version |
| :--- | :--- |
| `@lezer/common` | 1.5.2 |
| `@marijn/find-cluster-break` | 1.0.3 |
| `style-mod` | 4.1.3 |
| `w3c-keyname` | 2.2.8 |

---

## 4. Fonts — SIL Open Font License 1.1

Three variable fonts are inlined into the full build as base64 `data:` URLs by
`src/fonts.css`:

| Font | Package / version | Copyright statement as shipped |
| :--- | :--- | :--- |
| Inter Variable | `@fontsource-variable/inter` 5.3.0 | Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter) |
| IBM Plex Sans Variable | `@fontsource-variable/ibm-plex-sans` 5.3.0 | Copyright 2019 IBM Corp. All rights reserved. |
| Source Sans 3 Variable | `@fontsource-variable/source-sans-3` 5.3.0 | Google Inc. (the shipped `LICENSE` carries no other attribution line) |

### Reserved Font Names and bundling — what applies here

- **No Reserved Font Names are declared.** OFL §3 restricts Reserved Font Names,
  which the license defines as "any names specified as such after the copyright
  statement(s)." None of the three `LICENSE` files as installed carries a
  "with Reserved Font Name …" clause after its copyright statement, so §3
  imposes no naming restriction on this project. (Mermaid Studio does not modify
  the fonts in any case — the build only re-encodes the unmodified WOFF2 binaries
  as base64.)
- **Bundling is expressly permitted.** OFL §2 allows Original Versions to be
  "bundled, redistributed and/or sold with any software, provided that each copy
  contains the above copyright notice and this license." This document is that
  copy of the notice and license, and it must be distributed alongside the
  HTML artifact.
- **Selling the fonts alone is not permitted** (OFL §1). Mermaid Studio ships
  them only as embedded components of the application.
- **Documents created with the fonts are unaffected.** OFL's copyleft does not
  reach diagrams, SVGs, PNGs, or PDFs you export from Mermaid Studio.

---

## 5. License texts

### 5.1 The MIT License

Applies to Mermaid Studio itself and to every package marked MIT above. The
canonical text as shipped by `mermaid` is reproduced here; individual packages'
copyright lines are listed in the tables above and are incorporated by reference
in place of the placeholder line.

```
The MIT License (MIT)

Copyright (c) <year> <copyright holders — see the tables above>

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### 5.2 The ISC License

Applies to the D3 family and `internmap`. Text as shipped by `d3-shape`:

```
Copyright 2010-2022 Mike Bostock

Permission to use, copy, modify, and/or distribute this software for any purpose
with or without fee is hereby granted, provided that the above copyright notice
and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS
OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
THIS SOFTWARE.
```

### 5.3 The BSD 3-Clause License

Applies to `d3-sankey` and `d3-ease`. Text as shipped by `d3-sankey`:

```
Copyright 2015, Mike Bostock
All rights reserved.

Redistribution and use in source and binary forms, with or without modification,
are permitted provided that the following conditions are met:

* Redistributions of source code must retain the above copyright notice, this
  list of conditions and the following disclaimer.

* Redistributions in binary form must reproduce the above copyright notice,
  this list of conditions and the following disclaimer in the documentation
  and/or other materials provided with the distribution.

* Neither the name of the author nor the names of contributors may be used to
  endorse or promote products derived from this software without specific prior
  written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT OWNER OR CONTRIBUTORS BE LIABLE FOR
ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES
(INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES;
LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON
ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
(INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

### 5.4 SIL Open Font License, Version 1.1

Applies to Inter, IBM Plex Sans, and Source Sans 3. Text as shipped in each
`@fontsource-variable/*` package:

```
-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
```

---

## 6. Regenerating this inventory

The package list above reflects the bundle produced by `npm run build` against
the versions in `package-lock.json`. After changing a dependency, re-derive the
list from an esbuild metafile of `src/app.js` rather than from `node_modules`
directory listings — `node_modules` contains packages that are tree-shaken out
and never reach the artifact, and listing those would overstate what is being
redistributed.
