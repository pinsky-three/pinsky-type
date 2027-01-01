const fs=require('fs'),glyphs=require('../src/glyphs.json')
let source='// SPDX-License-Identifier: OFL-1.1\n// Copyright 2026 Bregy Malpartida. See ../../../fonts/OFL.txt\n'
source+='// Generated from the Pinsky Vertical glyphs. Run node rust/generate.cjs to update.\n'
for(const [name,f] of Object.entries(glyphs)){
 source+='# [rustfmt::skip]\npub(super) fn '+name.toLowerCase()+"(ch:char) -> Option<(i16,&'static [[i16;4]])> {\n    match ch as u32 {\n"
 for(const [c,[w,r]] of Object.entries(f))source+='        '+c.codePointAt(0)+' => Some(('+w+', &'+JSON.stringify(r)+')),\n'
 source+='        _ => None,\n    }\n}\n'
}
fs.writeFileSync(__dirname+'/src/glyphs.rs',source)
