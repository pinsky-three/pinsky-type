# Pinsky Vertical · Superficies

[Open the offline studio](index.html) · [Compare YouTube designs](https://github.com/pinsky-three/youtube/tree/main/vertical) · [Typeface](../index.html)

![PINSKY at three angles](transition.png)

The three views show 0°, 32° and 72° of the catenoid–helicoid family. Drag to orbit, or focus the canvas and use arrow keys. **Animar** varies the map parameter, **Extensión** scales the source patch, and **Ejes** isolates the centerlines. Hide **Superficie** to see the strokes from both sides. Choose **Exponencial**, **Tall**, PINSKY and k = 1.45 to study the arc motif used in the banner.

## A single stroke

PINSKY occupies eleven columns and contains fifteen connected pieces. Each piece is a line segment with a width. If a surface chart is X, sample the center at

    L(t) = X(x, y0 + t (y1 − y0)),   0 ≤ t ≤ 1

To transform the ink as well, replace x by x + (s − ½) width for s from 0 to 1. The font's verticals naturally become coordinate curves. Keeping a fixed line weight on screen is useful for a plotter or an animation. Mapping both edges gives the varying ink width induced by X.

Conformality is a property of the surrounding 2D chart. A single curve has only one tangent direction, so test using both partial derivatives of X. Their dot product must vanish and their lengths must match and be positive. A camera projection can still shorten lengths or alter angles.

- **Exponential** uses (exp(kz) − 1) / k with the identity at k = 0. A fixed x gives a fixed radius. The banner uses the same arcs with rotation, translation, scale and alternate colors.
- **Möbius** maps z to z / (1 + ikz). The pole stays outside the normalized ink domain.
- **Sphere** uses inverse stereographic projection of (u,v) = a(x,y), with local scale 2a / (1 + u² + v²).
- **Catenoid and helicoid** use (u,v) = k(x,y). The two coordinate maps are C = (cosh(v) sin(u), v, cosh(v) cos(u)) and H = (−sinh(v) cos(u), u, sinh(v) sin(u)). The family Xθ = cos(θ) C + sin(θ) H has metric cosh²(v)(du² + dv²) for all θ. With the input and coverage fixed, varying θ preserves the intrinsic length of each stroke. The exact centerline length is sinh(k y1) − sinh(k y0). Auto-framing can change its size on screen.
- **Möbius strip** is a free deformation with a half twist. The text stays on a single patch away from the seam. The standard parameterization used here generally changes angles.

## Take the strokes into a renderer

- **JSON** includes all sampled centerlines and contour points in right-handed XYZ with Y up. Each bar has its original normalized x, y0, y1 and width, glyph index, part index and accent flag. For the minimal family and strip, apply u = domain.offset + domain.k × x and v = domain.k × y before the chart. Other charts accept (x,y) directly. Camera pose is stored separately.
- **OBJ** with Ejes on exports individual line strips. With Ejes off it exports open quad ribbons. Draw both sides if the surface folds over. Groups ending in _orange indicate accents. JSON and OBJ omit the backing surface.
- **SVG** projects all ink or axes, including hidden paths, and fits their bounds to the page. **PNG** captures the shaded camera view, with a 2400 px long edge.
- [Examples](examples/) contain the original PINSKY preset exported at 32°. In Manim, use one VMobject per bar and pass its axis array to set_points_as_corners. Scale XYZ uniformly.

### Rust and Bevy

The [local crate](rust/src/lib.rs) has both cuts and requires no dependencies. Add it as a path dependency in your engine. Build the layout once, then vary the map or its parameters each frame. This example returns arrays directly convertible to Bevy Vec3. For a persistent mesh, update preallocated positions with Stroke::point instead of allocating new line vectors.

```rust
use pinsky_vertical::{layout, associate, Cut};

let word = layout("PINSKY", Cut::Regular, 0).unwrap();
let k = 0.54 * (2.7 / word.half_width).min(1.13 / word.half_height);
let theta = 32_f32.to_radians();
for bar in &word.strokes {
    let xyz = bar.axis(96, |x, y| associate(k*x, k*y, theta));
    // Use one line strip per bar. Keep gaps between separate pieces.
    // Replace associate with your chart, or return Vec3::from_array(...) here.
}
```

Use precomposed text in Rust. The browser normalizes input to NFC. From the rust directory, run `cargo test --offline` or `cargo run --offline --quiet --example lines > curves.obj`. This crate supplies geometry only. It has been tested independently of the host renderer.

### Rebuild

Open index.html directly without installing dependencies. For source changes, keep the sibling youtube/vertical directory in place. Run `npm install`, `npm test` and `npm run build` here. The build also writes the standalone YouTube comparison. Run `node rust/generate.cjs` after changing src/glyphs.json. The numerical checks test the metric locally and compare sampled lengths to the exact expression above.
