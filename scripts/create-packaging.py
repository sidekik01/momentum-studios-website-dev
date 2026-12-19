"""Generate original vector package illustrations. No stock/client imagery."""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
import base64, hashlib, math
root=Path(__file__).resolve().parent.parent
font=TTFont(root/'node_modules/@fontsource/knewave/files/knewave-latin-400-normal.woff')
glyphs=font.getGlyphSet(); cmap=font.getBestCmap(); upm=font['head'].unitsPerEm
logo=base64.b64encode((root/'public/brand/momentum-wordmark.png').read_bytes()).decode()
def text(word,x,y,size,fill,center=True,max_width=None):
 advances=[font['hmtx'][cmap.get(ord(c),'space')][0] for c in word]
 if max_width and sum(advances):
  size=min(size,max_width*upm/sum(advances))
 w=sum(advances)*size/upm
 x=x-w/2 if center else x
 paths=[]
 for char,advance in zip(word,advances):
  p=SVGPathPen(glyphs);glyphs[cmap.get(ord(char),'space')].draw(p)
  paths.append(f'<path d="{p.getCommands()}" transform="translate({x:.2f} {y}) scale({size/upm:.5f} {-size/upm:.5f})" fill="{fill}"/>')
  x+=advance*size/upm
 return ''.join(paths)
def barcode(key,x,y,w=75,h=20,color='#1e2119'):
 bits='110100'+''.join(f'{b:08b}' for b in hashlib.sha256(key.encode()).digest()[:8])+'110101'
 bw=w/len(bits)
 return ''.join(f'<rect x="{x+i*bw:.2f}" y="{y}" width="{bw:.2f}" height="{h}" fill="{color}"/>' for i,b in enumerate(bits) if b=='1')
def stamp(x,y,label,color='#e73523',r=24):
 pts=' '.join(f'{x+math.cos(i*math.pi/12)*(r if i%2==0 else r*.8):.1f},{y+math.sin(i*math.pi/12)*(r if i%2==0 else r*.8):.1f}' for i in range(24))
 return f'<polygon points="{pts}" fill="{color}"/>'+text(label,x,y+5,12,'#fff2bd')
def label(title,sub,base,ink,y=110,tag='ORIGINAL GOODS',num='01',width=160):
 s=f'<rect x="{135-width/2}" y="{y}" width="{width}" height="155" fill="{base}"/>'
 s+=f'<image href="data:image/png;base64,{logo}" x="{135-width*.33}" y="{y+10}" width="{width*.66}" height="22"/>'
 s+=text('STUDIO SPECIAL',135,y+44,9,ink)
 for i,line in enumerate(title.split('|')):s+=text(line,135,y+83+i*37,36,ink,max_width=width-12)
 s+=text(sub,135,y+132,10,ink,max_width=width-12)+barcode(sub,99,y+140,72,10,ink)
 return s
specs=[
('motion','MOTION','VIDEO PRODUCTION','#f3cc2f','#cb2c20','can'),
('crunch','CONTENT|CRUNCH','CONTENT SYSTEMS','#ff712e','#173ab1','box'),
('frames','FRESH|FRAMES','PHOTOGRAPHY','#a6cf38','#14399f','carton'),
('social','SOCIAL|POP','ORGANIC SOCIAL','#f34786','#14399f','bottle'),
('heat','PAID|HEAT','GOOGLE + META ADS','#e23922','#f8d63f','sauce'),
('sites','CLEAN|SITES','WEBSITE DEVELOPMENT','#244dc4','#fff1bb','tin'),
('blend','ORIGINAL|BLEND','CREATIVE DIRECTION','#efdcb8','#a12c21','bag')]
for index,(key,title,sub,base,ink,shape) in enumerate(specs):
 defs='''<defs><linearGradient id="metal"><stop stop-color="#74776e"/><stop offset=".2" stop-color="#f6f1d8"/><stop offset=".5" stop-color="#a5a89a"/><stop offset=".8" stop-color="#fff9de"/><stop offset="1" stop-color="#64695e"/></linearGradient><linearGradient id="shine"><stop stop-color="#000" stop-opacity=".3"/><stop offset=".18" stop-color="#fff" stop-opacity=".1"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient><filter id="shadow" x="-50%" y="-30%" width="200%" height="200%"><feDropShadow dx="6" dy="10" stdDeviation="6" flood-opacity=".3"/></filter><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".65" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope=".12"/></feComponentTransfer><feBlend in="SourceGraphic" mode="multiply"/></filter></defs>'''
 s='<ellipse cx="137" cy="314" rx="88" ry="10" fill="#000" opacity=".16"/>'
 if shape in ['can','tin']:
  s+=f'<g filter="url(#shadow)"><rect x="53" y="72" width="164" height="225" rx="18" fill="{base}"/><ellipse cx="135" cy="295" rx="82" ry="12" fill="url(#metal)"/><rect x="52" y="80" width="166" height="210" fill="{base}"/>'
  s+=label(title,sub,base,ink,107)
  s+=f'<rect x="53" y="79" width="164" height="212" fill="url(#shine)"/><ellipse cx="135" cy="76" rx="84" ry="15" fill="url(#metal)"/><ellipse cx="135" cy="73" rx="76" ry="10" fill="#c9c8b6" stroke="#727669"/>'
  if shape=='can':s+='<ellipse cx="135" cy="74" rx="17" ry="5" fill="#5a6257"/><ellipse cx="135" cy="71" rx="11" ry="4" fill="#c4c8b7"/>'
  else:s+='<rect x="120" y="55" width="30" height="18" rx="3" fill="#dacaac" stroke="#8a8a74"/>'
  s+=stamp(190,95,'FRESH',ink,22)+'</g>'
 elif shape=='box':
  s+=f'<g filter="url(#shadow)"><path d="M49 62 195 51 226 73 225 296 195 314 49 300Z" fill="{base}"/><path d="m195 51 31 22-1 223-30 18Z" fill="{ink}"/><path d="m49 62 146-11 31 22-146 12Z" fill="#ffbd76"/><path d="M49 62 195 73V314L49 300Z" fill="{base}"/>'
  s+=label(title,sub,base,ink,113,width=140)
  s+=stamp(72,90,'DAILY',ink,23)+text('100% ORIGINAL',130,292,10,ink)+'</g>'
 elif shape=='carton':
  s+=f'<g filter="url(#shadow)"><path d="m64 89 32-48h78l31 48v210l-24 15-117-12Z" fill="{base}"/><path d="m96 41 17 43-49 5Z" fill="#e6e6a3"/><path d="m113 84 61-43 31 48h-92Z" fill="#7c9a24"/><path d="M181 90h24v209l-24 15Z" fill="{ink}"/><path d="M96 33h78v10H96Z" fill="#e5e7b1" stroke="#819237"/>'
  s+=label(title,sub,base,ink,111,width=134)+text('FRESH PERSPECTIVE',134,293,9,ink)+'</g>'
 elif shape in ['bottle','sauce']:
  bottle='#dfac34' if shape=='sauce' else '#a7cee0'
  s+=f'<g filter="url(#shadow)"><path d="M109 57h52v41c0 24 39 27 39 62v132q0 19-20 19H90q-20 0-20-19V160c0-35 39-38 39-62Z" fill="{bottle}"/><path d="M109 57h52v41c0 24 39 27 39 62v132q0 19-20 19H90q-20 0-20-19V160c0-35 39-38 39-62Z" fill="url(#shine)"/><rect x="106" y="37" width="58" height="29" rx="4" fill="{ink}"/>'
  for x in range(111,161,5):s+=f'<path d="M{x} 41v20" stroke="#fff" opacity=".25"/>'
  s+=label(title,sub,base,ink,143,width=124)+stamp(180,146,'HOT' if shape=='sauce' else 'POP!',ink,23)+'</g>'
 elif shape=='bag':
  s+=f'<g filter="url(#shadow)"><path d="m66 62 136-9-8 26 22 219-31 14-139-9L64 87Z" fill="{base}"/><path d="m202 53-8 26 22 219-31 14-9-230Z" fill="#b6a17e"/><path d="m66 62 136-9-8 26-130 8Z" fill="#ccba95"/><path d="m58 300 14-14 107 3 6 23Z" fill="#c7b18a"/>'
  s+=label(title,sub,base,ink,114,width=132)+stamp(180,97,'HOUSE',ink,25)+'</g>'
 s+=f'<g opacity=".12" stroke="#2d291c" fill="none"><path d="m65 110 8 3m103 70 11 4M78 282l19-3M183 211l12-2M88 135l4 3M168 288l6 4"/><path d="M61 95v187M207 96v187"/></g>'
 out=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 270 340" role="img" aria-label="Momentum {title.replace("|"," ")} package">{defs}{s}</svg>'
 (root/f'public/products/{key}.svg').write_text(out)
print('Generated seven original packages with outlined lettering and supplied Momentum branding.')
