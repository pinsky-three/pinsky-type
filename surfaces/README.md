# Pinsky Three · Superficies

[Open the offline studio](index.html) · [Typeface](../index.html)

Explore ten mathematical maps with Pinsky Vertical lettering. Edit the text, rotate the surface and export a still image or the underlying geometry. Rendering and downloads run in your browser.

![Pinsky Vertical surface editor](preview.png)

The canvas fills the window. The controls stay fixed while you drag the artwork or zoom with the wheel. On a phone, **Ajustes** opens the sliders and export controls. The expand button hides the editor for a full-screen view. Press Escape or use the exit button to return.

Start with **PINSKY THREE** in Tall on the sphere. The arrows step through ten maps. The die varies the current parameters while keeping the text and camera. **Restablecer** restores the current map, view, spacing and layers without changing the text or cut. Click the classification beside the formula for definitions.

![PINSKY at three angles](transition.png)

For the original study, choose **Catenoide y helicoide**, PINSKY and Regular, enable **Superficie** and disable **Retícula**. The three views show 0°, 32° and 72° of the catenoid–helicoid family. Drag to orbit, or focus the canvas and use arrow keys. **Animar** varies the map parameter, **Extensión** scales the source patch, and **Ejes** isolates the centerlines. Hide **Superficie** to see the strokes from both sides. Choose **Exponencial**, **Tall**, PINSKY and k = 1.45 to study the arc motif used in the banner.

## A single stroke

PINSKY occupies eleven columns and contains fifteen connected pieces. Each piece is a line segment with a width. If a surface chart is X, sample the center at

    L(t) = X(x, y0 + t (y1 − y0)),   0 ≤ t ≤ 1

To transform the ink as well, replace x by x + (s − ½) width for s from 0 to 1. The font's verticals naturally become coordinate curves. Keeping a fixed line weight on screen is useful for a plotter or an animation. Mapping both edges gives the varying ink width induced by X.

Conformality is a property of the surrounding 2D chart. A single curve has only one tangent direction, so test using both partial derivatives of X. Their dot product must vanish and their lengths must match and be positive. A camera projection can still shorten lengths or alter angles.

- **Exponential** uses (exp(kz) − 1) / k with the identity at k = 0. A fixed x gives a fixed radius. The banner uses the same arcs with rotation, translation, scale and alternate colors.
- **Möbius** maps z to z / (1 + ikz). The pole stays outside the normalized ink domain.
- **Sphere** uses inverse stereographic projection of (u,v) = (ax + b, ay) with horizontal shift b, with local scale 2a / (1 + u² + v²).
- **Catenoid and helicoid** use (u,v) = k(x,y). The two coordinate maps are C = (cosh(v) sin(u), v, cosh(v) cos(u)) and H = (−sinh(v) cos(u), u, sinh(v) sin(u)). The family Xθ = cos(θ) C + sin(θ) H has metric cosh²(v)(du² + dv²) for all θ. With the input and coverage fixed, varying θ preserves the intrinsic length of each stroke. The exact centerline length is sinh(k y1) − sinh(k y0). Auto-framing can change its size on screen.
- **Möbius strip** is a free deformation with an odd number of half twists from one to seven. The text stays on a single patch away from the seam. The standard parameterization used here generally changes angles.
- **Torus** wraps the type around a unit ring. The tube has radius a and angle v + nu. Integer twist n keeps the chart periodic. Coverage scales both source coordinates.
- **Enneper** maps (u,v) to (u − u³/3 + uv², v − v³/3 + vu², u² − v²). The chart is conformal with length factor 1 + u² + v². Scale and horizontal shift select the patch.
- **Radial waves** use height a cos(ω√(u² + v²) + φ). Frequency ω is in radians per unit. The phase slider and JSON use degrees, converted to radians for the cosine.
- **Spiral** sets t = πnu, r = 1 + bu and maps to (r cos t, v + pt, r sin t). The settings control turns n across the interval [−1,1], flare b and rise p per radian.

## Take the strokes into a renderer

- **JSON** includes all sampled centerlines and contour points in right-handed XYZ with Y up. Each bar has its original normalized x, y0, y1 and width, glyph index, part index and accent flag. For the minimal family, strip, torus and Enneper, apply u = domain.offset + domain.k × x and v = domain.k × y before the chart. Other charts accept (x,y) directly. Camera pose is stored separately.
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

## Deploy on Railway

Connect the [standalone repository](https://github.com/pinsky-three/pinsky-surfaces) using its `main` branch, or use the `/surfaces` root directory in this repository. Railway [detects the Dockerfile](https://docs.railway.com/builds/dockerfiles) there. The image builds and tests the studio with Node and serves the resulting HTML with Caddy. No custom build command, start command or Railway config file is needed.

Caddy listens on the injected `PORT`, defaulting to 8080 locally. Set the service’s [HTTP healthcheck path](https://docs.railway.com/deployments/healthchecks) to `/healthz`. Generate a domain under Public Networking to make the service reachable.

To run the same image locally, use these commands and open [localhost:8080](http://localhost:8080).

```sh
docker build -t pinsky-surfaces .
docker run --rm -p 8080:8080 pinsky-surfaces
```

## Rebuild locally

Open `index.html` directly to use the studio offline. To change the source, use Node.js 24 and run the following from `surfaces/`.

```sh
npm ci
npm test
npm run build
```

The build embeds the logo, DM Sans font and studio code in `index.html`. The numerical checks cover the map parameters, geometric invariants, sampled stroke lengths and exports. Run `node rust/generate.cjs` after changing `src/glyphs.json`.
