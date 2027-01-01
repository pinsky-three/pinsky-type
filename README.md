# Pinsky Type

**Pinsky Vertical** is a display typeface by Bregy Malpartida. Every glyph is a set of vertical bars with square ends. The six letters in **PINSKY** take **2 + 1 + 2 + 2 + 2 + 2** columns. Gaps in the S, K and Y divide those eleven columns into fifteen rectangles.

[Download the repository](https://github.com/pinsky-three/pinsky-type/archive/refs/heads/main.zip) · [Fonts](fonts/) · [Rust geometry](surfaces/rust/) · [Licenses](LICENSES.md)

![Pinsky Vertical Regular and Tall, with labelled letters and numerals](specimen.png)

## Try it offline

Extract the ZIP and open `index.html` in a browser. Type a word, switch between Regular and Tall, then choose **Guardar SVG** to export the individual bars. Open `surfaces/index.html` to map those same bars onto a surface. Both pages include the fonts and work offline without installing anything.

## Surfaces

![PINSKY on a catenoid as it opens into a helicoid](surfaces/transition.png)

The [studio](surfaces/README.md) maps lettering onto ten mathematical surfaces and planar transformations. Export a PNG, a projected SVG, or the underlying paths and meshes as JSON or OBJ. The [Rust library](surfaces/rust/src/lib.rs) uses the same glyph data and has no external dependencies.

To sample the centre lines of PINSKY at 32° between a catenoid and a helicoid, run the example from the repository root.

```sh
cargo run --manifest-path surfaces/rust/Cargo.toml --locked --offline --quiet --example lines > curves.obj
```

## Using the fonts

Open both TTF files in Font Book to install **Pinsky Vertical** and **Pinsky Vertical Tall**. OTF is an alternative desktop format. Use one format per cut to avoid duplicate entries. The WOFF2 files are for websites.

- Type `PINSKY` in capitals at zero tracking for the original geometry. Use Regular for signatures and titles, Tall for square fields and denser compositions.
- Lowercase letters have their own forms. OpenType feature `ss01` switches lowercase input to the full-height capitals in apps that support stylistic sets.
- The fonts use a single ink. For the orange details in the S and Y, use **Firma** in the [tester](index.html) and choose **Guardar SVG**. **Una tinta** produces light artwork and **Papel** produces dark artwork. SVG exports have transparent backgrounds and contain the bars as editable rectangles. **Guía de letras** shows the character boundaries on screen.
- Each cut covers 326 code points, including Latin capitals and lowercase, Spanish punctuation and accents, digits, common symbols and selected mathematical characters. Keep a readable second face for captions, long text and equations. Some letter sequences intentionally look ambiguous at zero spacing.

## Profile artwork

[Square on black](artwork/profile.png) · [Square on orange](artwork/profile-orange.png) · [Wide on black](artwork/profile-wide.png)

All three are 1024 × 1024 PNGs with the complete signature inside the default circle. The black square version carries the three accent fragments of the portfolio mark. The wide version has thicker stems at small sizes. The matching SVGs and transparent one-colour **PINSKY** and **PINSKY THREE** wordmarks are in [artwork](artwork/).

## Design sources

| Source | How it informed this edition |
| --- | --- |
| [Original wordmark](source/wordmark.svg) | Regular P, I, N, S, K and Y use the measured rectangles, including small differences in spacing and bar heights. |
| Square signature | The Tall proportions come from a 1598 × 1600 mark with 78-pixel bars on a 152-pixel pitch. The [profile study](artwork/crops.png) preserves the positions of its three orange fragments. |
| The March 2024 `pinsky_font` study | The five words, read by turning the drawing a quarter turn counterclockwise, informed the reconstructions of A, C, D, E, F, H, L, M, O, R, T, U and V. The divisions between letters are inferred. |
| New extensions | B, G, J, Q, W, X and Z, lowercase, numerals, accents and symbols extend the same stroke vocabulary. These are proposed designs, with corresponding forms adapted to Tall. |

## Editing and verification

The editable recipes in [build.py](source/build.py) use a coordinate system measured down from the top of the capitals. Spaces separate columns, commas separate fragments within each column. The two sets of final coordinates are also available in [glyphs.json](source/glyphs.json). Each entry contains the advance followed by rectangles in x, y, width, height order.

For a full rebuild, use Python 3.12, Node.js 24 with npm, stable Rust and `rsvg-convert` from librsvg. Run these commands at the repository root. The build includes all source geometry.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r source/requirements.txt
.venv/bin/python source/build.py
node source/specimen.cjs
node surfaces/rust/generate.cjs
npm --prefix surfaces ci
npm --prefix surfaces test
npm --prefix surfaces run build
.venv/bin/python source/check.py
cargo test --locked --offline --manifest-path surfaces/rust/Cargo.toml
```

The checks compare every encoded outline and advance with the vector data, verify the PINSKY word against the supplied SVG after shaping, test Spanish and the stylistic set, and check profile crops, embedded notices and the surface geometry. Rasterised specimen labels can vary with the installed system fonts.

## Licenses

The code uses the [MIT License](LICENSE). The two Pinsky Vertical cuts and their glyph data use the [SIL Open Font License 1.1](fonts/OFL.txt). DM Sans has its [own OFL notice](source/DM-Sans-OFL.txt). The supplied logos and artwork remain reserved. See the [file-by-file scope](LICENSES.md).

## Deploy the type tester

The root Dockerfile serves the standalone type tester and fonts with Caddy.
Railway supplies `PORT`. The default is 8080 and `/healthz` returns `ok`.
The Surfaces studio has its own deployment.

```sh
docker build -t pinsky-type .
docker run --rm -p 8080:8080 pinsky-type
```
