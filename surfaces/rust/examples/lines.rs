use pinsky_vertical::{associate, layout, Cut};

fn main() {
    let l = layout("PINSKY", Cut::Regular, 0).unwrap();
    let k = 0.54 * (2.7 / l.half_width).min(1.13 / l.half_height);
    let theta = 32_f32.to_radians();
    let mut first = 1;
    for b in &l.strokes {
        let line = b.axis(96, |x, y| associate(x * k, y * k, theta));
        println!("g glyph_{}_part_{}", b.index, b.part);
        for [x, y, z] in &line {
            println!("v {x} {y} {z}")
        }
        print!("l");
        for i in first..first + line.len() {
            print!(" {i}")
        }
        println!();
        first += line.len();
    }
}
