# Pinsky Vertical

A display typeface based on Bregy Malpartida’s Pinsky Three lettering. It uses vertical bars with square ends. Their lengths and gaps carry the distinctions between letters. The six capitals in **PINSKY** take **2 + 1 + 2 + 2 + 2 + 2** columns. The gaps within the S, K and Y split those eleven columns into fifteen rectangles.

[Try the typeface offline](index.html) · [See the alphabet](specimen.png) · [Compare profile crops](artwork/crops.png)

## Surfaces

![PINSKY on a catenoid as it opens into a helicoid](surfaces/transition.png)

Open [the interactive studio](surfaces/index.html) locally to bend the lettering and export paths or meshes. The [geometry notes](surfaces/README.md) explain the maps and the [Rust library](surfaces/rust/) lets you supply your own surface.

The offline pages work independently. To rebuild the studio and the channel comparison together, clone [the YouTube project](https://github.com/pinsky-three/youtube) as `youtube` beside `pinsky-type`.

## Using the fonts

Open both TTF files in Font Book to install **Pinsky Vertical** and **Pinsky Vertical Tall**. OTF is an alternative desktop format. Use one format per cut to avoid duplicate entries. The WOFF2 files are for websites.

- Type `PINSKY` in capitals at zero tracking for the original geometry. Use Regular for signatures and titles, Tall for square fields and denser compositions.
- Lowercase letters have their own forms. OpenType feature `ss01` switches lowercase input to the full-height capitals in apps that support stylistic sets.
- The fonts use a single ink. For the orange details in the S and Y, use **Firma** in the [tester](index.html) and choose **Guardar SVG**. **Una tinta** produces light artwork and **Papel** produces dark artwork. SVG exports have transparent backgrounds and contain the bars as editable rectangles. **Guía de letras** shows the character boundaries on screen.
- Each cut covers 326 code points, including Latin capitals and lowercase, Spanish punctuation and accents, digits, common symbols and selected mathematical characters. Keep a readable second face for captions, long text and equations. Some letter sequences intentionally look ambiguous at zero spacing.

## YouTube

[Square on black](artwork/profile.png) · [Square on orange](artwork/profile-orange.png) · [Wide on black](artwork/profile-wide.png)

All three are 1024 × 1024 PNGs with the complete signature inside the default circle. The black square version carries the three accent fragments of the portfolio mark. The wide version has thicker stems at small sizes. The matching SVGs and transparent one-colour **PINSKY** and **PINSKY THREE** wordmarks are in [artwork](artwork/).

## Which forms came from the archive?

| Source in the artist’s workspace | How it informed this edition |
| --- | --- |
| `relaunch/assets/pinsky.svg`, copied into [source](source/wordmark.svg) | Regular P, I, N, S, K and Y use the measured rectangles, including small differences in the original spacing and bar heights. |
| `self/pinsky_square.png` | The Tall proportions come from this 1598 × 1600 mark, with 78-pixel bars on a 152-pixel pitch. The coloured artwork preserves the positions of its three orange fragments. The font rounds coordinates to its own units. |
| `self/pinsky_three/2024-03-21_03-20-29_UTC_1.jpg` and its `pinsky_font` caption | The five words, read by turning the image a quarter turn counterclockwise, informed the reconstructions of A, C, D, E, F, H, L, M, O, R, T, U and V. The divisions between letters are inferred. |
| New extensions | B, G, J, Q, W, X and Z, lowercase, numerals, accents and symbols extend the same stroke vocabulary. These are proposed designs, with corresponding forms adapted to Tall. |

## Editing and verification

The editable recipes in [build.py](source/build.py) use a coordinate system measured down from the top of the capitals. Spaces separate columns, commas separate fragments within each column. The two sets of final coordinates are also available in [glyphs.json](source/glyphs.json). Each entry contains the advance followed by rectangles in x, y, width, height order.

Run the following from this folder with Python 3.12, Node.js and rsvg-convert installed.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r source/requirements.txt
.venv/bin/python source/build.py
node source/specimen.cjs
.venv/bin/python source/check.py
```

The checks compare every encoded outline and advance with the vector data, verify the PINSKY word against the supplied SVG after shaping, test Spanish and the stylistic set, and check the profile crops. The offline tester uses the separately licensed [DM Sans](source/DM-Sans-OFL.txt) for controls and labels.
