//! Pinsky Vertical as centerlines on an arbitrary parameterized surface.
//! The returned coordinates are Y-up. Supply precomposed Unicode text.
mod glyphs;
#[derive(Clone, Copy)]
pub enum Cut {
    Regular,
    Tall,
}

#[derive(Clone, Debug)]
pub struct Stroke {
    pub glyph: char,
    pub index: usize,
    pub part: usize,
    pub accent: bool,
    pub x: f32,
    pub y0: f32,
    pub y1: f32,
    pub width: f32,
}

impl Stroke {
    /// Evaluate across the ribbon (s) and along its length (t), both in [0,1].
    pub fn point<T>(&self, s: f32, t: f32, map: impl FnOnce(f32, f32) -> T) -> T {
        map(
            self.x + (s - 0.5) * self.width,
            self.y0 + (self.y1 - self.y0) * t,
        )
    }
    /// Sample both endpoints and the intervening centerline. T may be Bevy Vec3.
    pub fn axis<T>(&self, segments: usize, map: impl Fn(f32, f32) -> T) -> Vec<T> {
        let n = segments.max(1);
        (0..=n)
            .map(|i| self.point(0.5, i as f32 / n as f32, &map))
            .collect()
    }
}
pub struct Layout {
    pub strokes: Vec<Stroke>,
    pub half_width: f32,
    pub half_height: f32,
}

/// The longest side of the ink box spans [-1,1]. Err carries the missing glyph.
pub fn layout(text: &str, cut: Cut, gap: i16) -> Result<Layout, char> {
    let lookup = match cut {
        Cut::Regular => glyphs::regular,
        Cut::Tall => glyphs::tall,
    };
    let mut strokes = Vec::new();
    let mut pen = 0f32;
    let (mut left, mut right, mut low, mut high) = (
        f32::INFINITY,
        f32::NEG_INFINITY,
        f32::INFINITY,
        f32::NEG_INFINITY,
    );
    for (index, glyph) in text.chars().enumerate() {
        let (adv, bars) = lookup(glyph).ok_or(glyph)?;
        for (part, &[x, y, w, h]) in bars.iter().enumerate() {
            let x = pen + x as f32;
            let width = w as f32;
            let y1 = -(y as f32);
            let y0 = y1 - h as f32;
            left = left.min(x);
            right = right.max(x + width);
            low = low.min(y0);
            high = high.max(y1);
            let accent = matches!((glyph, part), ('S', 1 | 2) | ('Y', 1));
            strokes.push(Stroke {
                glyph,
                index,
                part,
                x: x + width * 0.5,
                y0,
                y1,
                width,
                accent,
            });
        }
        pen += adv as f32 + gap as f32;
    }
    if strokes.is_empty() {
        return Ok(Layout {
            strokes,
            half_width: 0.,
            half_height: 0.,
        });
    }
    let k = 2. / (right - left).max(high - low);
    for b in &mut strokes {
        b.x = (b.x - (left + right) * 0.5) * k;
        b.y0 = (b.y0 - (low + high) * 0.5) * k;
        b.y1 = (b.y1 - (low + high) * 0.5) * k;
        b.width *= k;
    }
    Ok(Layout {
        strokes,
        half_width: (right - left) * k * 0.5,
        half_height: (high - low) * k * 0.5,
    })
}
/// Local isometry from catenoid (0) to helicoid (pi/2). Theta in radians.
pub fn associate(u: f32, v: f32, theta: f32) -> [f32; 3] {
    let (s, c) = theta.sin_cos();
    let (a, b) = u.sin_cos();
    let (h, k) = (v.sinh(), v.cosh());
    [c * k * a - s * h * b, c * v + s * u, c * k * b + s * h * a]
}
pub fn sphere(u: f32, v: f32) -> [f32; 3] {
    let r = u * u + v * v;
    [2. * u / (1. + r), 2. * v / (1. + r), (1. - r) / (1. + r)]
}
pub fn exponential(x: f32, y: f32, k: f32) -> [f32; 3] {
    if k == 0. {
        return [x, y, 0.];
    }
    let t = k * y;
    let r = (k * x).exp();
    [
        ((k * x).exp_m1() * t.cos() - 2. * (t * 0.5).sin().powi(2)) / k,
        r * t.sin() / k,
        0.,
    ]
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn signature() {
        let l = layout("PINSKY", Cut::Regular, 0).unwrap();
        assert_eq!(l.strokes.len(), 15);
        assert_eq!(l.strokes.iter().filter(|s| s.accent).count(), 3);
        assert_eq!(l.half_width, 1.);
        for b in l.strokes {
            for theta in [0., 0.6, std::f32::consts::FRAC_PI_2] {
                let pts = b.axis(128, |x, y| associate(x, y, theta));
                let len: f32 = pts
                    .windows(2)
                    .map(|p| {
                        (0..3)
                            .map(|i| (p[0][i] - p[1][i]).powi(2))
                            .sum::<f32>()
                            .sqrt()
                    })
                    .sum();
                assert!((len - (b.y1.sinh() - b.y0.sinh())).abs() < 1e-5);
            }
        }
    }
    #[test]
    fn spanish() {
        let l = layout("¡Perú! ¿Ñandú?", Cut::Tall, 40).unwrap();
        assert!(l.strokes.len() > 12);
        assert_eq!(layout("  ", Cut::Regular, 0).unwrap().strokes.len(), 0);
        assert!(layout("🚲", Cut::Regular, 0).is_err());
    }
}
