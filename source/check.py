"""Reload and shape all font formats. Compare outlines against source rectangles."""
import base64, io, json
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import RecordingPen
from xml.etree import ElementTree as ET
import uharfbuzz as hb
root=Path(__file__).resolve().parent.parent
models=json.loads((root/'source/glyphs.json').read_text())
assert set(models)=={'Regular','Tall'}
assert all(len(cut)==326 for cut in models.values())
assert (root/'source/glyphs.json').read_bytes()==(root/'surfaces/src/glyphs.json').read_bytes()
ofl=(root/'fonts/OFL.txt').read_text(encoding='utf-8').strip()
notices=(root/'surfaces/src/NOTICES.txt').read_text(encoding='utf-8')
for file in ['LICENSE', 'fonts/OFL.txt', 'source/DM-Sans-OFL.txt', 'surfaces/src/DM-Sans-OFL.txt']:
    assert (root/file).read_text(encoding='utf-8').strip() in notices, file
for directory in [root,root/'surfaces']:
    html=(directory/'index.html').read_text(encoding='utf-8')
    assert '<script type="text/plain" id="licenses">'+notices+'</script>' in html, directory
    dm=directory/('source' if directory==root else 'src')/'dm-sans.woff2'
    assert base64.b64encode(dm.read_bytes()).decode() in html, dm
tester=(root/'index.html').read_text(encoding='utf-8')
expected_fonts={f'PinskyVertical{cut}-Regular.{ext}' for cut in ('','Tall') for ext in ('ttf','otf','woff2')}
assert {p.name for p in (root/'fonts').glob('*') if p.suffix in {'.ttf','.otf','.woff2'}}==expected_fonts
def sort_boxes(glyph):
    pen=RecordingPen()
    glyph.draw(pen)
    boxes=[]
    for op,args in pen.value:
        if op=='moveTo': pts=[args[0]]
        elif op=='lineTo':pts.append(args[0])
        elif op=='closePath':
            if pts[-1]==pts[0]:pts.pop()
            assert len(pts)==4
            u,v=zip(*pts)
            assert len(set(u))==len(set(v))==2 and len(set(pts))==4
            boxes.append([min(u),984-max(v),max(u)-min(u),max(v)-min(v)])
        else:raise ValueError(op)
    return sorted(boxes)
for path in sorted((root/'fonts').iterdir()):
    if path.suffix not in {'.ttf','.otf','.woff2'}:continue
    tall='Tall' in path.stem
    model=models['Tall' if tall else 'Regular']
    ft=TTFont(path,checkChecksums=2)
    assert ft['name'].getDebugName(0)==ofl.splitlines()[0], path
    assert ft['name'].getDebugName(13)==ofl, path
    assert ft['name'].getDebugName(14)=='https://openfontlicense.org/', path
    if path.suffix in {'.ttf','.woff2'}:
        assert base64.b64encode(path.read_bytes()).decode() in tester, path
    gs=ft.getGlyphSet()
    cm=ft.getBestCmap()
    assert set(cm)==set(map(ord,model))
    for c,(adv,boxes) in model.items():
        g=gs[cm[ord(c)]]
        assert g.width==adv and sort_boxes(g)==sorted(boxes),(path,c)
    ft.flavor=None
    stream=io.BytesIO()
    ft.save(stream);f=hb.Font(hb.Face(stream.getvalue()))
    def shape(s,features=None):
        buf=hb.Buffer();buf.add_str(s);buf.guess_segment_properties()
        hb.shape(f,buf,features)
        result=[(i.codepoint,p.x_advance) for i,p in zip(buf.glyph_infos,buf.glyph_positions)]
        assert all(gid>0 for gid,adv in result),s
        return result
    assert shape('pinsky',{'ss01':1})==shape('PINSKY')
    assert shape('¿an\u0303o?')==shape('¿año?')
    shape('Pinsky Three · ¡Qué emoción! Acción, pingüino. = giro(01) θ ≈ 71.6°')
    boxes=[];cursor=0
    for gid,adv in shape('PINSKY'):
        boxes.extend((cursor+x,y,w,h) for x,y,w,h in sort_boxes(gs[ft.getGlyphName(gid)]))
        cursor+=adv
    if not tall:
        source=ET.parse(root/'source/wordmark.svg')
        expected=sorted((4*(float(r.get('x'))-36.5)+56,4*(float(r.get('y'))-33.5),160,4*int(r.get('height'))) for r in source.iter() if r.get('width')=='40')
        assert sorted(boxes)==expected
    print(path.name,len(cm),'OK')
for svg in (root/'artwork').glob('profile*.svg'):
    bars=list(ET.parse(svg).getroot())[1:]
    assert len(bars)==15
    for bar in bars:
        x,y,w,h=[float(bar.get(key)) for key in ['x','y','width','height']]
        assert max((i-512)**2+(j-512)**2 for i in [x,x+w] for j in [y,y+h])<512**2
    assert svg.with_suffix('.png').stat().st_size<4_000_000
    print(svg.name,'OK')
