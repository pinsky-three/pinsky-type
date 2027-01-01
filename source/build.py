"""Build Pinsky Vertical. Coordinates describe bars from the top down.
Run with Python 3.12 and the dependencies in requirements.txt.
"""
from pathlib import Path
import json, math, unicodedata as ud, re, base64, os
from xml.etree import ElementTree as ET
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.agl import UV2AGL
ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT/'source'
STUDIO = ROOT/'surfaces'/'src'
# Reuse the first build's creation time for reproducible font binaries.
os.environ.setdefault('SOURCE_DATE_EPOCH', '1798222839')
OFL = (ROOT/'fonts'/'OFL.txt').read_text(encoding='utf-8').strip()
COPYRIGHT = OFL.splitlines()[0]
(ROOT/'fonts').mkdir(exist_ok=True)
(ROOT/'artwork').mkdir(exist_ok=True)
# Tokens are individual columns. A comma separates the fragments in a column.
tokens = dict(
    F='0-246', N='33-246', D='33-213', U='0-168', P='0-117',
    A='0-168,207-246', C='0-39,207-246', E='0-39,104-142,207-246',
    H='0-63,101-140,179-246', R='0-63,101-246', T='0-39', L='207-246',
    M='104-142', S='0-117,213-245', Z='0-32,133-247', K='0-105,141-246',
    B='129-246', J='0-39,129-246', V='0-117,158-246', Q='0-86,125-213',
    O='0-213', X='33-105,141-213', W='39-207', Y='0-86,125-246',
    a='69-246', b='69-211', c='69-102,213-246', d='69-102,144-177,213-246',
    e='69-102,144-177', f='69-102', g='213-246', h='69-246,273-304',
    i='0-36,69-246', j='0-36,69-304', k='69-139,176-246', l='102-246',
    m='143-177', n='69-176', o='83-232', p='69-304', q='69-211,269-304',
    r='69-156,213-246', s='69-102,159-246', t='69-211,243-274', u='69-176,210-246',
    v='69-211', w='103-211', x='86-140,175-228', y='86-228,263-300',
    z='69-129,165-246',
)
# The six capitals below will be replaced with the measured logo contours.
letters = {
 'A':'A F','B':'F Q','C':'F C','D':'F D','E':'F E','F':'F 0-39,104-142',
 'G':'F 0-39,105-246','H':'H F','I':'F','J':'L F','K':'F K','L':'F L',
 'M':'N F','N':'F N','O':'N N','P':'F P','Q':'N 33-183,213-246','R':'F R',
 'S':'S Z','T':'F T','U':'F U','V':'U F','W':'U B U','X':'X X','Y':'P F','Z':'Z S',
 'a':'s a','b':'F b','c':'a c','d':'b F','e':'a d','f':'33-246 e',
 'g':'q p','h':'F l','i':'i','j':'j','k':'F k','l':'0-232','m':'l a l','n':'a l',
 'o':'o o','p':'p b','q':'b p','r':'a f','s':'r s','t':'0-211,239-274 f',
 'u':'a b','v':'b a','w':'b 124-246 b','x':'x x','y':'q 69-274','z':'s r',
 '0':'D M D','1':'33-73 F','2':'J S','3':'E F','4':'P 76-246',
 '5':'Y 0-38,105-213','6':'F 0-39,119-213','7':'T O','8':'K K','9':'33-127,207-246 F',
}
symbols={
 '!':'0-169,L','?':'T,103-154,L 0-140','¡':'T,77-246','¿':'105-246 T,90-143,L',
 '.':'L',',':'207-280',':':'64-103,L',';':'64-103,207-280',"'":'0-60','"':'0-60 0-60',
 '‘':'-18-35','’':'0-53','“':'-18-35 -18-35','”':'0-53 0-53','‚':'193-252','„':'193-252 193-252',
 '…':'L L L','·':'108-138','•':'90-156','-':'M','–':'M M','—':'M M M','_':'221-256 221-256',
 '+':'M 53-193 M','=':'71-106,140-175 71-106,140-175','/':'150-246 75-171 0-96',
 '\\':'0-96 75-171 150-246','|':'-20-266','(':'32-214 C',')':'C 32-214',
 '[':'F 0-32,214-246',']':'0-32,214-246 F','{':'M K C','}':'C K M',
 '<':'M 42-82,164-204','>':'42-82,164-204 M','«':'M 42-82,164-204 M 42-82,164-204',
 '»':'42-82,164-204 M 42-82,164-204 M','*':'61-92,153-185 94-151 61-92,153-185',
 '#':'69-101,146-178 F F 69-101,146-178','%':'0-54,180-246 M 0-66,192-246',
 '@':'D 93-189 48-191,L','&':'120-216 E 90-166,L','$':'S -26-272 Z',
 '^':'58-95 T 58-95','~':'97-143 68-114 97-143','`':'0-33 46-78',
 '°':'0-72 0-72','º':'0-84,M 0-84,M','ª':'0-40,61-84,M 0-84,M',
 '€':'M F E','£':'M F T,L','¥':'P,M2 B P,M2','¢':'39-208 -12-258 39-74,171-208',
 '©':'D 61-185 D','®':'D 59-187 65-117,151-186 D','™':'T F T 0-116 20-116 0-116',
 '§':'39-132,207-246 T,114-207','¶':'0-135 F F','†':'60-99 F 60-99','‡':'65-97,156-188 F 65-97,156-188',
 '−':'108-139 108-139','×':'70-102,149-181 M 70-102,149-181','÷':'M T,M,L M',
 '±':'M,L 40-174,L M,L','≠':'71-106,140-175 25-221 71-106,140-175',
 '≈':'67-106,148-187 43-82,124-163 67-106,148-187',
 '≤':'M,L 42-82,147-181,L','≥':'42-82,147-181,L M,L','∞':'65-182 88-158 65-182',
 'π':'0-36,67-246 0-36,67-246','θ':'D 65-98,145-178 D','φ':'W -18-264 W',
 'Δ':'87-246 T,L 87-246','Σ':'0-63,M,181-246 E','α':'b z','β':'0-304 Q',
 'λ':'124-246 0-128 124-246','μ':'p a','Ω':'33-168,L 33-168,L',
 '∫':'L 0-246 T','√':'148-189 185-246 64-207 T','∂':'B T,95-246',
 '→':'M M 44-81,165-202 M','←':'M 44-81,165-202 M M',
 '↑':'62-98 F 62-98','↓':'148-184 F 148-184',
 '²':'0-26,56-115 0-75,91-115','³':'0-23,45-68,93-116 0-116','¹':'0-117',
 '⁰':'12-106 12-106','ⁿ':'0-115 25-115','₀':'139-234 139-234','₁':'129-246',
 '₂':'129-155,185-246 129-205,221-246','₃':'129-152,176-199,223-246 129-246',
 'Æ':'A F E','Œ':'D F E','Ø':'N 88-158 O','Ð':'M F D','Þ':'F 66-173','Ł':'M F L',
 'æ':'s a d','œ':'o a d','ø':'o m o','ð':'b 0-38,83-232','þ':'0-304 b','ł':'M 0-232',
 'ß':'33-246 0-80,119-225','ı':'a','ẞ':'F S Z','ƒ':'43-280 T,M',
}
tokens['M2']='161-197'
def intervals(part):
    for item in part.split(','):
        for ran in tokens.get(item,item).split(','):
            m=re.fullmatch(r'(-?\d+)-(-?\d+)',ran)
            assert m,ran
            yield tuple(map(int,m.groups()))
def pattern(recipe):
    cols=recipe.split()
    return (68*len(cols),[(14+68*i,a,40,b-a) for i,c in enumerate(cols) for a,b in intervals(c)])
base={ch:pattern(recipe) for ch,recipe in (letters|symbols).items()}
for ch in ' \u00a0':base[ch]=(112,[])
base['\u2009']=(52,[])
# Direct, lossless extraction of each vertical segment from the studio SVG.
raw=sorted((int(float(r.get('x'))-36.5),int(float(r.get('y'))-33.5),40,int(r.get('height'))) for r in ET.parse(SRC/'wordmark.svg').iter() if r.get('width')=='40')
edges=[0,135,204,340,478,613,749]
for ch,x0,x1 in zip('PINSKY',edges,edges[1:]):
    base[ch]=(x1-x0,[(x-x0+14,y,w,h) for x,y,w,h in raw if x0<=x<x1])
# Accents use only short uprights. Their positions follow the base letter.
accents={'\u0301':[(12,0,28)],'\u0300':[(-12,0,28)],'\u0302':[(-22,13,22),(22,0,22)],
 '\u0308':[(-28,0,28),(28,0,28)],'\u0303':[(-27,14,24),(27,-3,24)],
 '\u030a':[(0,-3,35)],'\u0327':[(0,0,36)],'\u0304':[(-26,0,22),(26,0,22)],
 '\u030c':[(-22,0,22),(22,13,22)],'\u0306':[(0,10,22)],'\u0307':[(0,0,26)]}
def accent(ch,mark):
    width,rects=base['ı' if ch=='i' else ch]
    top=min(y for _,y,_,_ in rects)
    bars=[]
    for dx,dy,h in accents[mark]:
        w=28 if len(accents[mark])>1 else 34
        if width<100:dx=round(dx*.61);w=19 if len(accents[mark])>1 else 26
        bars.append((width//2+dx-w//2,max(268,max(y+d for _,y,_,d in rects)+17) if mark=='\u0327' else top-54+dy,w,h))
    return width,rects+bars
for code in range(192,384):
    ch=chr(code);parts=ud.normalize('NFD',ch)
    if ch!='ģ' and len(parts)==2 and parts[0] in letters and parts[1] in accents:base[ch]=accent(*parts)
def tall(master):
    # The artist’s 1598 x 1600 square uses steps of 152, strokes of 78.
    out={}
    for ch,(w,rects) in master.items():
        items=[(round((x-14)/68)*152+37,round(y*1600/246),round(width*78/40),round(h*1600/246)) if width==40 else (round(x*152/68),round(y*1600/246),round(width*152/68),round(h*1600/246)) for x,y,width,h in rects]
        out[ch]=(round(w/68)*152 if rects else round(w*152/68),items)
    for ch,cols in {'P':[[0,1600],[0,724]],'I':[[0,1600]],'N':[[0,1600],[306,1600]],
                    'S':[[0,724,1294,1600],[0,306,724,1600]],'K':[[0,1600],[0,724,876,1600]],'Y':[[0,724,1294,1600],[0,1600]]}.items():
        out[ch]=(152*len(cols),[(37+i*152,ys[j],78,ys[j+1]-ys[j]) for i,ys in enumerate(cols) for j in range(0,len(ys),2)])
    return out
base['ģ']=(136,base['g'][1]+[(51,14,34,35)])
def name(c):
    return UV2AGL.get(ord(c),'uni%04X'%ord(c))
def scale(master,cap):
    def unit(i):return round(984*i/cap)
    return {ch:(unit(adv),[(unit(x),unit(y),unit(x+w)-unit(x),unit(y+h)-unit(y)) for x,y,w,h in items]) for ch,(adv,items) in master.items()}
def make(master,cut,tt):
    family='Pinsky Vertical'+(' Tall' if cut else '')
    ps=family.replace(' ','')+'-Regular'
    cmap={ord(c):name(c) for c in master}
    assert len(cmap)==len(set(cmap.values()))
    glyphs={'.notdef':(544,[(56,0,160,984),(328,0,160,984),(248,420,48,144)])}
    glyphs.update({name(ch):g for ch,g in master.items()})
    fb=FontBuilder(1280,isTTF=tt)
    fb.setupGlyphOrder(list(glyphs))
    fb.setupCharacterMap(cmap)
    outlines={};metrics={}
    for g,(adv,rects) in glyphs.items():
        pen=TTGlyphPen(None) if tt else T2CharStringPen(adv,None)
        for x,y,w,h in rects:
            assert w>0 and h>0 and x>=0 and x+w<=adv,(g,x,y,w,h,adv)
            top=984-y
            pts=[(x,top),(x+w,top),(x+w,top-h),(x,top-h)]
            if not tt:pts.reverse()
            pen.moveTo(pts[0])
            for p in pts[1:]:pen.lineTo(p)
            pen.closePath()
        outlines[g]=pen.glyph() if tt else pen.getCharString()
        metrics[g]=(adv,min((p[0] for p in rects),default=0))
    if tt:fb.setupGlyf(outlines)
    else:fb.setupCFF(ps,{'FullName':family+' Regular','FamilyName':family,'Weight':'Regular'},outlines,{})
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=1250,descent=-275,lineGap=0)
    fb.setupNameTable({
        'familyName':family, 'styleName':'Regular', 'uniqueFontIdentifier':'1.000;PINS;'+ps,
        'fullName':family+' Regular', 'psName':ps, 'version':'Version 1.000',
        'description':'Vertical display type based on the Pinsky Three wordmark and pinsky_font studies by Bregy Malpartida.',
        'copyright': COPYRIGHT, 'designer': 'Bregy Malpartida',
        'licenseDescription': OFL, 'licenseInfoURL': 'https://openfontlicense.org/',
    })
    fb.setupOS2(sTypoAscender=1250,sTypoDescender=-275,sTypoLineGap=0,usWinAscent=1250,usWinDescent=275,sxHeight=708,sCapHeight=984,usWeightClass=400,fsSelection=0xC0,version=4,fsType=0)
    fb.setupPost()
    fb.setupMaxp()
    # Optional full-height setting for lowercase input.
    pairs=[(name(c),name(c.upper())) for c in master if c.islower() and c.upper() in master and c!=c.upper()]
    addOpenTypeFeaturesFromString(fb.font, 'languagesystem DFLT dflt; languagesystem latn dflt; feature ss01 { featureNames {name "Full-height letters";}; ' + ' '.join('sub '+a+' by '+b+';' for a,b in pairs)+' } ss01;')
    pre=ROOT/'fonts'/ps
    fb.save(pre.with_suffix('.ttf' if tt else '.otf'))
    if tt:
        fb.font.flavor='woff2';fb.save(pre.with_suffix('.woff2'))
def join(master,s):
    pen=0;rects=[]
    for ch in s:
        adv,rs=master[ch]
        rects.extend((x+pen,y,w,h) for x,y,w,h in rs);pen+=adv
    return rects
def export_svg(name,width,height,rects):
    body='\n'.join(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{color}"/>' for x,y,w,h,color in rects)
    (ROOT/'artwork'/(name+'.svg')).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">\n{body}\n</svg>')
data={'Regular':scale(base,246),'Tall':scale(tall(base),1600)}
for cut,master in data.items():
    for tt in [True,False]:make(master,cut=='Tall',tt)
    seen={}
    for c,(advance,rects) in master.items():
        assert not rects or tuple(rects) not in seen, c
        seen[tuple(rects)]=c
        for j,(x,y,w,h) in enumerate(rects):
            for a,b,u,v in rects[:j]:
                assert max(x,a)>=min(x+w,a+u) or max(y,b)>=min(y+h,b+v), (cut,c)
    print(cut,len(master),'characters')
    for phrase in ('PINSKY','PINSKY THREE'):
        rs=join(master,phrase);x0=rs[0][0]
        export_svg(phrase.lower().replace(' ','-')+'-'+cut.lower(),max(x+w for x,y,w,h in rs)-x0, max(y+h for x,y,w,h in rs),[(x-x0,y,w,h,'#151410') for x,y,w,h in rs])
assert sorted((x-14,y,w,h) for x,y,w,h in join(base,'PINSKY'))==raw
glyphs = json.dumps(data,separators=(',',':'),ensure_ascii=False)
for dest in [SRC, STUDIO]:
    (dest/'glyphs.json').write_text(glyphs, encoding='utf-8')
# The square signature had three orange fragments in otherwise pale ink.
black='#111110';paper='#f6f5f0';orange='#fb651a'
for key,master,scale_,bg,fg,accent in [
    ('profile',tall(base),.426,black,paper,orange),
    ('profile-orange',tall(base),.426,orange,black,paper),
    ('profile-wide',base,1.128,black,paper,orange)]:
    rs=join(master,'PINSKY'); x0=min(x for x,y,w,h in rs)
    width=max(x+w for x,y,w,h in rs)-x0; height=max(y+h for x,y,w,h in rs)
    result=[(0,0,1024,1024,bg)]
    for i,(x,y,w,h) in enumerate(rs):
        color=accent if i in (6,7,13) else fg
        result.append((round(512+(x-x0-width/2)*scale_,3),round(512+(y-height/2)*scale_,3),round(w*scale_,3),round(h*scale_,3),color))
    export_svg(key,1024,1024,result)
# The studio also builds in a container with only surfaces/ available.
notices = '\n\n'.join([
    'Code\n' + (ROOT/'LICENSE').read_text(encoding='utf-8').strip(),
    'Pinsky Vertical and Pinsky Vertical Tall\n' + OFL,
    'DM Sans\n' + (SRC/'DM-Sans-OFL.txt').read_text(encoding='utf-8').strip(),
    'Pinsky logos and supplied artwork © 2026 Bregy Malpartida. All rights reserved.',
]) + '\n'
(STUDIO/'NOTICES.txt').write_text(notices, encoding='utf-8')
page=(SRC/'tester.html').read_text().replace('%NOTICES%', notices)
for key,path in {'DM':'source/dm-sans.woff2','REG':'fonts/PinskyVertical-Regular.woff2','TALL':'fonts/PinskyVerticalTall-Regular.woff2','TTF':'fonts/PinskyVertical-Regular.ttf','TTALL':'fonts/PinskyVerticalTall-Regular.ttf'}.items():
    page=page.replace('%'+key+'%',base64.b64encode((ROOT/path).read_bytes()).decode())
(ROOT/'index.html').write_text(page.replace('%DATA%',glyphs), encoding='utf-8')
