"""Gera public/dados/pirambu.geojson a partir de uma exportação do Overpass Turbo (GeoJSON).

Como usar:
  1. Em overpass-turbo.eu, rode a consulta abaixo e use Exportar -> GeoJSON -> baixar.
  2. python3 scripts/gerar-dados-mapa.py arquivo1.geojson [arquivo2 ...]   (aceita também o .json direto da API)
O script recorta tudo pelo contorno externo de src/data/limites.ts (casco convexo da área "oculta").

Consulta (Overpass QL):
  [out:json][timeout:90];
  (
    way["building"](-3.7260,-38.5650,-3.6985,-38.5300);
    way["highway"](-3.7260,-38.5650,-3.6985,-38.5300);
    way["natural"~"coastline|beach|sand|water"](-3.7260,-38.5650,-3.6985,-38.5300);
    way["man_made"~"groyne|pier|breakwater"](-3.7260,-38.5650,-3.6985,-38.5300);
    way["leisure"](-3.7260,-38.5650,-3.6985,-38.5300);
    way["landuse"](-3.7260,-38.5650,-3.6985,-38.5300);
    relation["building"](-3.7260,-38.5650,-3.6985,-38.5300);
  );
  (._;>;);
  out body;
Dados: © colaboradores do OpenStreetMap (ODbL). Mantenha o crédito no mapa.
"""
import re, sys, os
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import json, math, hashlib
ARQUIVOS = sys.argv[1:] or ["export.geojson"]
_lim = open(os.path.join(RAIZ, "src/data/limites.ts"), encoding="utf-8").read()
def _lista(nome):
    m = re.search(r"const " + nome + r": \[number, number\]\[\] = \[(.*?)\n\];", _lim, re.S)
    return [tuple(float(x) for x in t) for t in re.findall(r"\[(-?[\d.]+), (-?[\d.]+)\]", m.group(1))]
Q = _lista("oculta")
def hull(pts):
    pts=sorted(set(pts)); 
    def cr(o,a,b): return (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
    lo=[]; 
    for p in pts:
        while len(lo)>=2 and cr(lo[-2],lo[-1],p)<=0: lo.pop()
        lo.append(p)
    up=[]
    for p in reversed(pts):
        while len(up)>=2 and cr(up[-2],up[-1],p)<=0: up.pop()
        up.append(p)
    return lo[:-1]+up[:-1]   # anti-horário
H=hull(Q)
def inside_convex(pt,poly):   # poly anti-horário
    x,y=pt
    for i in range(len(poly)):
        a,b=poly[i],poly[(i+1)%len(poly)]
        if (b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0])<-1e-12: return False
    return True
def clip_poly(subject,clip):  # Sutherland–Hodgman, clip convexo anti-horário
    out=subject
    for i in range(len(clip)):
        a,b=clip[i],clip[(i+1)%len(clip)]
        ins=lambda p:(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])>=0
        def inter(p,q):
            dx,dy=q[0]-p[0],q[1]-p[1]; ex,ey=b[0]-a[0],b[1]-a[1]
            den=dx*ey-dy*ex
            t=((a[0]-p[0])*ey-(a[1]-p[1])*ex)/den
            return (p[0]+t*dx,p[1]+t*dy)
        inp=out; out=[]
        if not inp: break
        s=inp[-1]
        for e in inp:
            if ins(e):
                if not ins(s): out.append(inter(s,e))
                out.append(e)
            elif ins(s): out.append(inter(s,e))
            s=e
    return out
def clip_line(line,clip):   # devolve lista de trechos dentro do convexo (Cyrus–Beck por segmento)
    trechos=[];atual=[]
    for i in range(len(line)-1):
        p,q=line[i],line[i+1]; t0,t1=0.0,1.0; ok=True
        dx,dy=q[0]-p[0],q[1]-p[1]
        for j in range(len(clip)):
            a,b=clip[j],clip[(j+1)%len(clip)]
            nx,ny=-(b[1]-a[1]),(b[0]-a[0])         # normal para dentro (anti-horário)
            num=nx*(p[0]-a[0])+ny*(p[1]-a[1]); den=nx*dx+ny*dy
            if abs(den)<1e-15:
                if num<0: ok=False;break
            else:
                t=-num/den
                if den>0: t0=max(t0,t)
                else: t1=min(t1,t)
            if t0>t1: ok=False;break
        if not ok:
            if len(atual)>1: trechos.append(atual)
            atual=[]; continue
        a1=(p[0]+dx*t0,p[1]+dy*t0); b1=(p[0]+dx*t1,p[1]+dy*t1)
        if not atual or atual[-1]!=a1:
            if len(atual)>1: trechos.append(atual)
            atual=[a1]
        atual.append(b1)
        if t1<1.0:
            trechos.append(atual); atual=[]
    if len(atual)>1: trechos.append(atual)
    return trechos
r5=lambda p:[round(p[0],5),round(p[1],5)]
def centroid(ring): 
    n=len(ring)-1 if ring[0]==ring[-1] else len(ring)
    return (sum(p[0] for p in ring[:n])/n,sum(p[1] for p in ring[:n])/n)
def _carregar(caminho):
    """Lê GeoJSON do Overpass Turbo OU o JSON direto da API do Overpass (consulta com "out geom;")."""
    d=json.load(open(caminho,encoding="utf-8"))
    if "features" in d: return d["features"]
    saida=[]
    for e in d.get("elements",[]):
        if e.get("type")!="way" or not e.get("geometry"): continue
        pts=[[g["lon"],g["lat"]] for g in e["geometry"]]; t=e.get("tags",{})
        fechada=len(pts)>3 and pts[0]==pts[-1]
        area=fechada and ("building" in t or "leisure" in t or "landuse" in t or t.get("natural") in ("sand","beach","water","wood","scrub") or t.get("area")=="yes")
        geom={"type":"Polygon","coordinates":[pts]} if area else {"type":"LineString","coordinates":pts}
        saida.append({"type":"Feature","id":"way/%s"%e["id"],"properties":t,"geometry":geom})
    return saida
fs=[]; _vistos=set()
for _a in ARQUIVOS:                      # vários arquivos: junta tudo e tira repetidos
    for _f in _carregar(_a):
        _i=_f.get("id") or id(_f)
        if _i in _vistos: continue
        _vistos.add(_i); fs.append(_f)
out=[]
# ---- costa -> linha única (leste->oeste)
segs=[f["geometry"]["coordinates"] for f in fs if f["properties"].get("natural")=="coastline"]
key=lambda p:(round(p[0],6),round(p[1],6))
start=min(segs,key=lambda s:-max(s[0][0],s[-1][0]))   # trecho mais a leste
if start[0][0]<start[-1][0]: start=start[::-1]
cadeia=list(start); usados=[id(start)]; resto=[s for s in segs if s is not start]
while resto:
    fim=key(cadeia[-1]); achou=False
    for s in resto:
        if key(s[0])==fim: cadeia+=s[1:]; resto.remove(s); achou=True; break
        if key(s[-1])==fim: cadeia+=s[::-1][1:]; resto.remove(s); achou=True; break
    if not achou: print("cadeia quebrada, sobram",len(resto)); break
print("costa:",len(cadeia),"pontos; leste",cadeia[0],"oeste",cadeia[-1])
E_,W_=cadeia[0],cadeia[-1]
terra=cadeia+[(W_[0]-0.03,W_[1]),(W_[0]-0.03,-3.75),(E_[0]+0.03,-3.75),(E_[0]+0.03,E_[1])]
mar=cadeia+[(W_[0]-0.03,W_[1]),(W_[0]-0.03,-3.67),(E_[0]+0.03,-3.67),(E_[0]+0.03,E_[1])]
def area(p): return sum(p[i][0]*p[(i+1)%len(p)][1]-p[(i+1)%len(p)][0]*p[i][1] for i in range(len(p)))/2
for nome,poly in (("terra",terra),("mar",mar)):
    if area(poly)<0: poly=poly[::-1]
    c=clip_poly(poly,H)
    print(nome,len(c),"pontos")
    out.append({"type":"Feature","properties":{"k":nome},"geometry":{"type":"Polygon","coordinates":[[r5(p) for p in c]+[r5(c[0])]]}})
out.append({"type":"Feature","properties":{"k":"costa"},"geometry":{"type":"LineString","coordinates":[r5(p) for p in cadeia if inside_convex(p,H)]}})
# ---- demais feições
def altura(p):
    h=p.get("height")
    if h:
        try: return max(2.5,min(60,float(str(h).replace("m","").replace(",",".").strip())))
        except: pass
    l=p.get("building:levels")
    if l:
        try: return max(2.5,min(60,float(l)*3+0.5))
        except: pass
    return 5.0
MAJ={"primary","secondary","tertiary","trunk","primary_link","secondary_link","tertiary_link","trunk_link"}
MIN={"residential","service","living_street","unclassified"}
cont={}
predios=[]
def add(k,geom,props=None):
    pr={"k":k}; pr.update(props or {}); out.append({"type":"Feature","properties":pr,"geometry":geom}); cont[k]=cont.get(k,0)+1
for f in fs:
    p=f["properties"]; g=f["geometry"]
    if g["type"]=="Polygon":
        ring=g["coordinates"][0]
        if not inside_convex(centroid(ring),H): continue
        if "building" in p:
            if p["building"] in ("roof","carport","pavilion"): hh=3.0
            else: hh=altura(p)
            t=int(hashlib.md5(p["@id"].encode()).hexdigest(),16)%4
            predios.append({"ring":ring[:-1] if ring[0]==ring[-1] else ring,"h":hh,"t":t})
        elif p.get("leisure") in ("pitch","sports_centre"): add("quadra",{"type":"Polygon","coordinates":[[r5(q) for q in ring]]})
        elif p.get("leisure") in ("park","playground"): add("verde",{"type":"Polygon","coordinates":[[r5(q) for q in ring]]})
        elif p.get("natural")=="sand": add("areia",{"type":"Polygon","coordinates":[[r5(q) for q in ring]]})
        elif p.get("highway")=="pedestrian": add("praca",{"type":"Polygon","coordinates":[[r5(q) for q in ring]]})
    elif g["type"]=="LineString":
        hw=p.get("highway"); mm=p.get("man_made")
        if mm in ("breakwater","groyne","pier"):
            for tr in clip_line(g["coordinates"],H): add("espigao",{"type":"LineString","coordinates":[r5(q) for q in tr]})
        elif hw in MAJ or hw in MIN or hw=="pedestrian":
            cl=1 if hw in MAJ else (2 if hw in MIN else 3)
            for tr in clip_line(g["coordinates"],H):
                pr={"c":cl}
                if p.get("name"): pr["n"]=p["name"]
                add("via",{"type":"LineString","coordinates":[r5(q) for q in tr]},pr)

# ---------------------------------------------------------------------------------------
# Prédios: limpeza (sobreposição = "tremido"), prédios grandes acinzentados e modelos à mão
# ---------------------------------------------------------------------------------------
KX=111320*math.cos(math.radians(3.712)); KY=110574          # metros por grau
def m2(poly): return abs(area(poly))*KX*KY
def diametro(poly):
    return max(math.hypot((a[0]-b[0])*KX,(a[1]-b[1])*KY) for a in poly for b in poly)
def casco(pts):
    pts=sorted(set(pts))
    cr=lambda o,a,b:(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
    lo=[]
    for q in pts:
        while len(lo)>=2 and cr(lo[-2],lo[-1],q)<=0: lo.pop()
        lo.append(q)
    up=[]
    for q in reversed(pts):
        while len(up)>=2 and cr(up[-2],up[-1],q)<=0: up.pop()
        up.append(q)
    return lo[:-1]+up[:-1]
def area(p): return sum(p[i][0]*p[(i+1)%len(p)][1]-p[(i+1)%len(p)][0]*p[i][1] for i in range(len(p)))/2

# (a) tira lascas minúsculas
for b in predios: b["a"]=m2(b["ring"])
predios=[b for b in predios if b["a"]>=8]
# (b) sobreposição: se um prédio está mais de 45% dentro de outro maior, some o menor
CEL=0.0004; grade={}
for i,b in enumerate(predios):
    xs=[q[0] for q in b["ring"]]; ys=[q[1] for q in b["ring"]]
    b["bb"]=(min(xs),min(ys),max(xs),max(ys)); b["casco"]=casco([tuple(q) for q in b["ring"]]); b["rm"]=False
    for cx in range(int(b["bb"][0]/CEL),int(b["bb"][2]/CEL)+1):
        for cy in range(int(b["bb"][1]/CEL),int(b["bb"][3]/CEL)+1): grade.setdefault((cx,cy),[]).append(i)
vistos=set(); removidos=0
for ids in grade.values():
    for ia in ids:
        for ib in ids:
            if ia>=ib or (ia,ib) in vistos: continue
            vistos.add((ia,ib)); A,B=predios[ia],predios[ib]
            if A["rm"] or B["rm"]: continue
            a,b_=A["bb"],B["bb"]
            if a[2]<b_[0] or b_[2]<a[0] or a[3]<b_[1] or b_[3]<a[1]: continue
            menor,maior=(A,B) if A["a"]<=B["a"] else (B,A)
            if len(maior["casco"])<3: continue
            inter=clip_poly([tuple(q) for q in menor["ring"]],maior["casco"] if area(maior["casco"])>0 else maior["casco"][::-1])
            if len(inter)>=3 and m2(inter)/menor["a"]>0.45: menor["rm"]=True; removidos+=1
predios=[b for b in predios if not b["rm"]]
# casinhas minúsculas (viram "cubinhos" no 3D e poluem o mapa): menores que 28 m², ou até 45 m² se muito altas
antes=len(predios)
predios=[b for b in predios if b["t"]==5 or not (b["a"]<28 or (b["a"]<45 and b["h"]>=4.5))]
print("casinhas minúsculas removidas:",antes-len(predios))
print("prédios sobrepostos removidos:",removidos)
# (c) encolhe cada prédio ~25 cm para abrir uma fresta entre vizinhos; tons; prédios grandes
grandes=0
for k,b in enumerate(predios):
    c=centroid(b["ring"]+[b["ring"][0]]); f=max(0.88,1-0.5/math.sqrt(b["a"]))
    ring=[(c[0]+(q[0]-c[0])*f,c[1]+(q[1]-c[1])*f) for q in b["ring"]]
    t=b["t"]
    if b["a"]>700 or diametro(b["ring"])>42: t=4; grandes+=1        # estrutura grande: cinza-claro
    h=round(b["h"]+(k%9)*0.03,2)                                    # topos nunca no mesmo plano (evita tremor)
    add("pred",{"type":"Polygon","coordinates":[[r5(q) for q in ring]+[r5(ring[0])]]},{"h":h,"t":t})
print("prédios grandes (cinza):",grandes)

# (d) Moema Távora: não existe no OpenStreetMap; modelado sobre a foto de satélite.
#     Pontos em pixels da foto (953x645, norte para cima). 1 px = 0,075 m.
#     Escala e posição escolhidas por busca: máxima folga das ruas e nenhuma invasão dos vizinhos
#     (o pixel (520,62), na Rua Marcílio Dias, ficou 4 m a leste e 5 m a sul do ponto de referência).
M_ESC=0.075; M_LNG=-38.5500944+4/KX; M_LAT=-3.712199+0.0002207-5/KY
def px(p): return (M_LNG+(p[0]-520)*M_ESC/KX, M_LAT-(p[1]-62)*M_ESC/KY)
def circ(c,r,n=14): return [(c[0]+r*math.cos(2*math.pi*i/n),c[1]+r*math.sin(2*math.pi*i/n)) for i in range(n)]
MODELOS=[
  # (pontos em px, altura, base, tom)   tom: 2 telhado, 4 cinza-claro (ginásio/tanque), 5 árvore
  ([(132,26),(500,160),(418,376),(45,258)],9.0,0,4),                                  # ginásio (telhado metálico)
  ([(508,152),(565,128),(918,238),(902,360),(792,625),(735,608),(212,432),(246,346),
    (445,382),(768,462),(772,336),(540,262)],7.0,0,2),                                # prédio em U (telhado cerâmico)
  (circ((525,218),22),11.0,0,4),                                                       # caixa-d'água
  (circ((590,335),68),8.0,2.5,5),                                                      # árvore do pátio
  (circ((125,455),85),8.0,2.5,5),                                                      # árvore grande
  (circ((600,600),50),7.0,2.5,5),
  (circ((340,572),38),6.0,2.5,5),
]
ESC=[px(q) for pts,_,_,_ in MODELOS[:2] for q in pts]
zona=casco(ESC)
ant=len(out)
# tira qualquer prédio do OSM que invada a área da escola
def dentro_poly(pt,poly):
    x,y=pt;c=False
    for i in range(len(poly)):
        a,b=poly[i],poly[i-1]
        if (a[1]>y)!=(b[1]>y) and x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]: c=not c
    return c
n0=len(out)
out[:]=[f for f in out if not (f["properties"]["k"]=="pred" and dentro_poly(centroid(f["geometry"]["coordinates"][0]),zona))]
print("prédios do OSM removidos da área da escola:",n0-len(out))
def circ_m(c,r,n=14): return [(c[0]+r*math.cos(2*math.pi*i/n)/KX,c[1]+r*math.sin(2*math.pi*i/n)/KY) for i in range(n)]
def poligono(ring,h,b,cor): add("pred",{"type":"Polygon","coordinates":[[r6(q) for q in ring]+[r6(ring[0])]]},{"h":h,"b":b,"t":3,"cor":cor})
r6=lambda p:[round(p[0],6),round(p[1],6)]
for pts,h,base,tom in MODELOS:
    if tom==5:   # palmeira (tronco fino + copa em estrela, duas camadas)
        ring=[px(q) for q in pts]; c=centroid(ring+[ring[0]]); r=max(3.8,max(math.hypot((q[0]-c[0])*KX,(q[1]-c[1])*KY) for q in ring)*0.55)
        def est_m(rr,fi):
            return [(c[0]+(rr if i%2==0 else rr*0.38)*math.cos(math.pi*i/5+fi)/KX,c[1]+(rr if i%2==0 else rr*0.38)*math.sin(math.pi*i/5+fi)/KY) for i in range(10)]
        poligono(circ_m(c,0.45,6),9.5,0,"#8a6a45")
        poligono(est_m(r,0),10.2,9.4,"#4f7f38"); poligono(est_m(r*0.8,math.pi/10),10.9,10.2,"#6a9a44")
        continue
    ring=[px(q) for q in pts]
    add("pred",{"type":"Polygon","coordinates":[[r5(q) for q in ring]+[r5(ring[0])]]},{"h":h,"b":base,"t":tom})

# ---------------------------------------------------------------------------------------
# (e) Maquete do Polo do Pirambu (Areninha, quadras, arquibancadas, muretas, árvores)
#     Desenhada sobre a foto de satélite do Google Maps (1145x585 px, norte para cima).
#     A foto é ajustada ao mapa por mínimos quadrados: os 4 cantos do campo (foto) contra os
#     4 cantos do campo no OpenStreetMap (metros a partir do ponto do Polo). Escala resultante ~0,22 m/px.
# ---------------------------------------------------------------------------------------
POLO=(-38.5444985,-3.714376)
CAMPO_PX=[(385,108),(822,196),(768,487),(326,391)]            # NO, NE, SE, SO (foto)
CAMPO_M=[(-93.5,62.6),(2.1,41.6),(-10.2,-20.3),(-105.7,0.7)]  # mesmos cantos no OSM (m)
zp=[complex(x,-y) for x,y in CAMPO_PX]; zm=[complex(x,y) for x,y in CAMPO_M]
pm=sum(zp)/4; mm_=sum(zm)/4
A=sum((a-pm).conjugate()*(b-mm_) for a,b in zip(zp,zm))/sum(abs(a-pm)**2 for a in zp)
def pg(q):  # pixel da foto -> [lng, lat]
    z=A*(complex(q[0],-q[1])-pm)+mm_
    return (POLO[0]+z.real/KX, POLO[1]+z.imag/KY)
print("maquete: escala %.3f m/px, giro %.1f graus"%(abs(A),math.degrees(math.atan2(A.imag,A.real))))
r6=lambda p:[round(p[0],6),round(p[1],6)]
def poly_g(pts): 
    r=[pg(q) for q in pts]; return {"type":"Polygon","coordinates":[[r6(q) for q in r]+[r6(r[0])]]}
def chao(pts,cor): add("chao",poly_g(pts),{"cor":cor})
def linha(pts): add("marca",{"type":"LineString","coordinates":[r6(pg(q)) for q in pts]})
def bloco(pts,h,cor,b=0): add("pred",poly_g(pts),{"h":h,"b":b,"t":3,"cor":cor})
def lerp(a,b,t): return (a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)
NO,NE,SE,SO=CAMPO_PX
def Pc(u,v):  # u: oeste->leste (0..1), v: norte->sul (0..1) dentro do campo
    return lerp(lerp(NO,NE,u),lerp(SO,SE,u),v)
def mureta(pts,larg=4.5,h=0.9,cor="#d9733f",pular=()):
    n=len(pts)
    for i in range(n):
        if i in pular: continue
        a,b=pts[i],pts[(i+1)%n]; dx,dy=b[0]-a[0],b[1]-a[1]; d=math.hypot(dx,dy) or 1
        nx,ny=-dy/d*larg/2,dx/d*larg/2
        bloco([(a[0]+nx,a[1]+ny),(b[0]+nx,b[1]+ny),(b[0]-nx,b[1]-ny),(a[0]-nx,a[1]-ny)],h,cor)
def cx(c,r,n=24): return [(c[0]+r*math.cos(2*math.pi*i/n),c[1]+r*math.sin(2*math.pi*i/n)) for i in range(n+1)]

todos=[]
# quadras ao lado do campo (cimento/piso claro) com muretas laranja
Q1=[(160,240),(230,127),(298,163),(228,276)]
Q2=[(262,12),(402,48),(372,158),(240,122)]
chao(Q2,"#b9bec3"); chao(Q1,"#a3bcc6"); todos+=Q1+Q2
# quadra 1 (piso claro): meio de quadra com círculo azul, duas meias-luas verdes e linhas brancas
_A,_B,_D=Q1[0],Q1[1],Q1[3]
_ab=(_B[0]-_A[0],_B[1]-_A[1]); _ad=(_D[0]-_A[0],_D[1]-_A[1]); _L=math.hypot(*_ab); _W=math.hypot(*_ad)
def Qp(u,v): return (_A[0]+_ab[0]*u+_ad[0]*v,_A[1]+_ab[1]*u+_ad[1]*v)
_ex=(_ab[0]/_L,_ab[1]/_L); _ey=(_ad[0]/_W,_ad[1]/_W)
def meia(extremo,r):
    c=Qp(extremo,.5); sg=1 if extremo==0 else -1
    return [(c[0]+r*(sg*math.cos(t)*_ex[0]+math.sin(t)*_ey[0]),c[1]+r*(sg*math.cos(t)*_ex[1]+math.sin(t)*_ey[1]))
            for t in [(-90+i*15)*math.pi/180 for i in range(13)]]
for ex_ in (0,1):
    chao(meia(ex_,_W*.42),"#6aa87a"); linha(meia(ex_,_W*.42))
linha([Qp(.04,.06),Qp(.96,.06),Qp(.96,.94),Qp(.04,.94),Qp(.04,.06)]); linha([Qp(.5,.06),Qp(.5,.94)])
chao(cx(Qp(.5,.5),_W*.13,20),"#3f7fc4"); linha(cx(Qp(.5,.5),_W*.2))
# quadra 2 (piso cinza): linhas laterais, linha de meio e linhas de ataque
_a,_b,_c,_d=Q2
def Q2p(u,v): return lerp(lerp(_a,_b,u),lerp(_d,_c,u),v)
linha([Q2p(.05,.07),Q2p(.95,.07),Q2p(.95,.93),Q2p(.05,.93),Q2p(.05,.07)]); linha([Q2p(.5,.07),Q2p(.5,.93)])
linha([Q2p(.3,.07),Q2p(.3,.93)]); linha([Q2p(.7,.07),Q2p(.7,.93)])
mureta(Q1); mureta(Q2)
# campo de grama sintética
chao([NO,NE,SE,SO],"#2f6b3d")
margem=[Pc(-0.012,-0.02),Pc(1.012,-0.02),Pc(1.012,1.02),Pc(-0.012,1.02)]
mureta(margem,pular=(2,))                                      # lado sul fica com as arquibancadas
todos+=[NO,NE,SE,SO]
# marcações do campo (linhas brancas)
linha([NO,NE,SE,SO,NO]); linha([Pc(.5,0),Pc(.5,1)]); linha(cx(Pc(.5,.5),41))
for u0,u1 in ((0,.165),(1,.835)):
    linha([Pc(u0,.2),Pc(u1,.2),Pc(u1,.8),Pc(u0,.8)])
for u0,u1 in ((0,.055),(1,.945)):
    linha([Pc(u0,.37),Pc(u1,.37),Pc(u1,.63),Pc(u0,.63)])
# arquibancadas (3 degraus) ao longo da lateral sul
dx,dy=((SO[0]-NO[0])+(SE[0]-NE[0]))/2,((SO[1]-NO[1])+(SE[1]-NE[1]))/2; dn=math.hypot(dx,dy); nx,ny=dx/dn,dy/dn
for u0,u1 in ((.02,.45),(.51,.96)):
    for k,(d0,d1) in enumerate(((18,26),(26,34),(34,42))):
        a,b=Pc(u0,1),Pc(u1,1)
        bloco([(a[0]+nx*d0,a[1]+ny*d0),(b[0]+nx*d0,b[1]+ny*d0),(b[0]+nx*d1,b[1]+ny*d1),(a[0]+nx*d1,a[1]+ny*d1)],0.6*(k+1),"#aab4bb")
        todos+=[(a[0]+nx*42,a[1]+ny*42),(b[0]+nx*42,b[1]+ny*42)]
# terrenos ao redor do Polo (vegetação costeira): terra batida e manchas de grama, vistos no satélite
TERRA=[
 [(395,70),(455,50),(530,62),(600,90),(680,108),(740,120),(790,150),(760,175),(700,165),(600,130),(470,110),(420,100)],
 [(300,175),(375,140),(365,230),(335,310),(325,390),(255,385),(258,300),(285,230)],
 [(135,288),(190,285),(230,330),(185,345),(140,320)],
 [(205,20),(262,8),(245,92),(200,100)],
 [(520,490),(740,520),(745,585),(515,585)],
 [(300,500),(440,490),(500,540),(480,585),(330,585)],
 [(935,225),(1000,245),(1085,300),(1045,320),(990,320),(945,280)],
 [(1015,345),(1065,335),(1080,395),(1045,420),(1020,400)],
 [(1015,470),(1055,465),(1050,525),(1015,520)],
 [(1050,500),(1110,495),(1100,525),(1050,525)],
]
GRAMA=[
 [(290,200),(330,190),(325,260),(290,270)],[(300,320),(335,310),(330,360),(295,370)],
 [(520,520),(600,500),(640,540),(560,560)],[(350,520),(420,500),(430,560),(360,565)],
 [(500,70),(560,80),(540,102),(505,96)],[(595,95),(632,105),(612,125)],
 [(1030,440),(1060,430),(1065,480),(1030,490)],[(660,540),(720,535),(725,575),(665,572)],
]
for q in TERRA: chao(q,"#cfae7d")
for q in GRAMA: chao(q,"#a3ad63")
# construções pequenas e areia
chao([(680,110),(780,125),(775,175),(680,165)],"#e6d3a0")
bloco([(455,45),(528,60),(520,115),(455,100)],4.0,"#e6e2d8")
bloco([(578,130),(635,138),(632,155),(578,148)],3.0,"#b9644d")
todos+=[(455,45),(528,60),(680,110),(780,125),(775,175)]
chao([(895,335),(945,268),(985,300),(938,368)],"#9aa0a6"); chao([(805,525),(880,396),(958,452),(925,545)],"#848a91")
# postes de iluminação (altos, finos)
for u,v in ((.04,-.05),(.5,-.05),(.96,-.05),(.04,1.05),(.96,1.05)):
    c=Pc(u,v); bloco(cx(c,3,4),16.0,"#8d9399")
# árvores (copa arredondada em 3 camadas sobre um tronco) e palmeiras (tronco fino + copa em estrela)
def estrela(c,r,n=5,fi=0.0):
    pts=[]
    for i in range(2*n):
        rr=r if i%2==0 else r*0.38; a=math.pi*i/n+fi
        pts.append((c[0]+rr*math.cos(a),c[1]+rr*math.sin(a)))
    return pts
def palmeira(c,r=16):
    bloco(cx(c,2.2,6),9.5,"#8a6a45")
    bloco(estrela(c,r,5),10.2,"#4f7f38",9.4)
    bloco(estrela(c,r*0.8,5,math.pi/10),10.9,"#6a9a44",10.2)
def arvore(c,r): palmeira(c,max(15,r*0.8))
for c,r in (((190,432),22),((222,462),24),((255,440),20),((238,500),20),((205,478),18),((292,447),20),((318,478),17),((170,420),16),((200,405),14),((335,512),17),((360,545),15),((445,545),15),((470,520),13),((568,553),14),((600,535),12),
               ((1120,200),20),((1125,228),17)): arvore(c,r)
for c in ((352,186),(356,236),(300,286),(294,338),(282,372),(358,16),(386,32),(1095,335),(1100,352),(1050,426),(1078,423),(190,132),(285,292),(325,312),(330,360),(440,472),(520,468),(498,482),(312,420)): palmeira(c)
todos+=[(190,432),(255,500),(185,430)]
ZMQ=casco([pg(q) for q in todos])
def centro_ring(f): return centroid(f["geometry"]["coordinates"][0])
n0=len(out)
out[:]=[f for f in out if not (f["properties"]["k"] in ("pred","quadra") and "cor" not in f["properties"] and "b" not in f["properties"]
        and dentro_poly(centro_ring(f),ZMQ))]
print("OSM (prédios/quadras) trocados pela maquete do Polo:",n0-len(out))
# Quebra-mares que o OpenStreetMap guarda como "terra" (dedos de areia): redesenhados como espigão (pedra).
# Pontas e bases lidas numa prévia do mapa (1 px = 1,2 m, canto noroeste em -38.5620, -3.7040), conferidas no satélite.
def _pv(xd,yd):
    return [-38.5620+xd*1.11*1.2/KX, -3.7040-yd*1.11*1.2/KY]
for ponta,base in (((240,2),(200,100)),((610,78),(525,210)),((880,272),(815,372)),((1715,597),(1650,765))):
    add("espigao",{"type":"LineString","coordinates":[r6(_pv(*ponta)),r6(_pv(*base))]})
# ---------------------------------------------------------------------------------------
# (f) Esporão do Bingolão: solo, mato costeiro, árvores, pedras e a caixa d'água (maquete)
#     Desenhado sobre a foto de satélite do Google Maps (1087x617 px, norte para cima, ~0,51 m/px),
#     ajustada ao mapa pelos 4 cantos do campo da Areninha. Representação artística (não realista).
# ---------------------------------------------------------------------------------------
SAT_PX=[(118,287),(303,323),(275,448),(90,408)]
_zs=[complex(x,-y) for x,y in SAT_PX]; _ps=sum(_zs)/4
_As=sum((a-_ps).conjugate()*(b-mm_) for a,b in zip(_zs,zm))/sum(abs(a-_ps)**2 for a in _zs)
def ps(q):  # pixel da foto de satélite -> [lng, lat]
    z=_As*(complex(q[0],-q[1])-_ps)+mm_
    return (POLO[0]+z.real/KX, POLO[1]+z.imag/KY)
def chao_s(pts,cor,suave=False): 
    r=[ps(q) for q in pts]; add("chao",{"type":"Polygon","coordinates":[[r6(q) for q in r]+[r6(r[0])]]},dict({"cor":cor},**({"suave":1} if suave else {})))
import random
_rng=random.Random(7)
SOLO=[(700,92),(742,100),(790,118),(795,160),(782,230),(768,300),(752,340),(745,400),(712,470),(700,500),(640,470),(560,420),(500,385),(520,330),(545,300),(565,250),(590,200),(620,150),(660,115)]
chao_s(SOLO,"#d3a06b")
# sombra da caixa d'água (cai para leste, como no satélite)
TQ=(739,166)
chao_s([(739,148),(796,152),(806,164),(796,178),(739,182)],"#8f6140")
# manchas no chão do esporão (só cor e forma, lidas no satélite: o solo muda de cor com a vegetação e o relevo)
MANCHAS=[
 ("#bf936a",[(715,205),(745,205),(760,235),(740,250),(718,235)]),
 ("#b98f62",[(670,230),(705,222),(728,248),(725,275),(695,290),(672,270)]),
 ("#b98f62",[(662,282),(700,288),(722,318),(712,335),(680,326)]),
 ("#bf936a",[(612,332),(655,336),(705,366),(700,392),(650,376)]),
 ("#b98f62",[(545,330),(600,340),(610,380),(560,390)]),
 ("#bf936a",[(640,386),(690,396),(700,412),(660,420)]),
 ("#a8795a",[(704,285),(728,288),(731,328),(712,330)]),
 ("#a8795a",[(655,350),(713,352),(713,384),(660,388)]),
 ("#b08a5c",[(708,192),(730,184),(752,188),(748,200),(722,203)]),
 ("#b08a5c",[(660,330),(690,325),(712,345),(700,352),(670,350)]),
 ("#b79a68",[(522,351),(554,356),(560,410),(528,418)]),
 ("#b79a68",[(630,345),(660,350),(655,368),(628,362)]),
 ("#a98055",[(654,398),(699,396),(700,418),(662,422)]),
 ("#b79a68",[(608,437),(654,440),(648,478),(612,470)]),
 ("#b8905f",[(495,322),(530,318),(540,350),(538,388),(505,392),(492,360)]),
]
def _mistura(c1,c2,t):
    a_=[int(c1[i:i+2],16) for i in (1,3,5)]; b_=[int(c2[i:i+2],16) for i in (1,3,5)]
    return "#%02x%02x%02x"%tuple(round(a_[i]*(1-t)+b_[i]*t) for i in range(3))
for cor,q in MANCHAS:
    cx_=sum(x for x,y in q)/len(q); cy_=sum(y for x,y in q)/len(q)
    chao_s([(cx_+(x-cx_)*0.6,cy_+(y-cy_)*0.6) for x,y in q],_mistura("#d3a06b",cor,0.6),True)    # menores e mais próximas do solo
# faixa de terra/areia misturada e vegetação na rua acima da Areninha (entre a rua e a praia)
def est_geo(c,rr,fi):
    return [(c[0]+(rr if i%2==0 else rr*0.38)*math.cos(math.pi*i/5+fi)/KX,c[1]+(rr if i%2==0 else rr*0.38)*math.sin(math.pi*i/5+fi)/KY) for i in range(10)]
def palma(c,r=3.6):
    poligono(circ_m(c,0.45,6),9.5,0,"#8a6a45")
    poligono(est_geo(c,r,_rng.uniform(0,1)),10.2,9.4,"#4f7f38"); poligono(est_geo(c,r*0.8,math.pi/10),10.9,10.2,"#6a9a44")
def lobo(c,r,n=12):   # contorno irregular (copa de amendoeira, larga e arredondada)
    return [(c[0]+r*_rng.uniform(0.78,1.15)*math.cos(2*math.pi*i/n)/KX,c[1]+r*_rng.uniform(0.78,1.15)*math.sin(2*math.pi*i/n)/KY) for i in range(n)]
def arvore_larga(c):
    r=_rng.uniform(3.8,5.2)
    poligono(circ_m(c,0.55,6),5.2,0,"#6d5438")
    poligono(lobo(c,r),8.6,4.6,_rng.choice(["#3f6b3a","#4a7a40"]))
    poligono(lobo((c[0]+0.6/KX,c[1]+0.6/KY),r*0.68),9.8,8.2,"#5b8a45")
def px_sat(g):  # [lng, lat] -> pixel da foto de satélite
    m=((g[0]-POLO[0])*KX,(g[1]-POLO[1])*KY); z=(complex(*m)-mm_)/_As+_ps; return (z.real,-z.imag)
def faixa_geo(L,larg,cor,suave=False,larg_dir=None):   # polilinha (lng,lat) -> faixa de largura fixa em metros, pintada no chão
    esq=[];dr=[]
    for i,q in enumerate(L):
        a=L[max(0,i-1)]; b=L[min(len(L)-1,i+1)]
        dx,dy=(b[0]-a[0])*KX,(b[1]-a[1])*KY; n=math.hypot(dx,dy) or 1; nx,ny=-dy/n,dx/n
        ld=larg if larg_dir is None else larg_dir
        esq.append((q[0]+nx*larg/KX,q[1]+ny*larg/KY)); dr.append((q[0]-nx*ld/KX,q[1]-ny*ld/KY))
    ring=esq+dr[::-1]; add("chao",{"type":"Polygon","coordinates":[[r6(q) for q in ring]+[r6(ring[0])]]},dict({"cor":cor},**({"suave":1} if suave else {})))
def faixa_px(pts,larg,cor): faixa_geo([ps(q) for q in pts],larg/2,cor)
# (as faixas retas de pedra da borda foram retiradas)
def _densa(L,passo=4.0):
    r=[L[0]]
    for a,b in zip(L,L[1:]):
        d=math.hypot((b[0]-a[0])*KX,(b[1]-a[1])*KY); n=max(1,int(d/passo))
        r+=[(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n) for k in range(1,n+1)]
    return r
# trilhas claras: a estradinha de terra do lado leste (vem do OSM) e duas trilhas vistas no satélite
SOLO_GEO=SOLO
rem=[]
for f in list(out):
    pr=f["properties"]
    if pr["k"]=="via" and not pr.get("n") and f["geometry"]["type"]=="LineString":
        pts=[px_sat(q) for q in _densa(f["geometry"]["coordinates"])]
        if sum(dentro_poly(q,SOLO) for q in pts)>=0.6*len(pts): rem.append(f)
for f in rem:
    out.remove(f); cont["via"]-=1
print("estradinha reta do OSM removida:",len(rem))
def suaviza(pts,n=2):
    for _ in range(n):
        nv=[pts[0]]
        for a_,b_ in zip(pts,pts[1:]): nv+=[(0.75*a_[0]+0.25*b_[0],0.75*a_[1]+0.25*b_[1]),(0.25*a_[0]+0.75*b_[0],0.25*a_[1]+0.75*b_[1])]
        nv.append(pts[-1]); pts=nv
    return pts
faixa_px(suaviza([(505,420),(556,380),(578,360),(622,337),(658,324),(696,328),(716,318)]),2.6,"#efd1b5")
faixa_px(suaviza([(560,300),(585,262),(612,230),(640,195),(662,165),(690,150)]),2.6,"#efd1b5")
# ondas: riscos brancos no mar, paralelos à praia (entre o quebra-mar oeste e o esporão)
seg=[q for q in _densa(cadeia) if 140<px_sat(q)[0]<545 and 60<px_sat(q)[1]<300]
_n=len(seg)
seg=[(sum(seg[j][0] for j in range(max(0,i-5),min(_n,i+6)))/len(range(max(0,i-5),min(_n,i+6))),sum(seg[j][1] for j in range(max(0,i-5),min(_n,i+6)))/len(range(max(0,i-5),min(_n,i+6)))) for i in range(_n)]   # suaviza o recorte da costa
print("costa p/ ondas:",len(seg),"pontos")
acum=[0.0]
for i in range(1,len(seg)): acum.append(acum[-1]+math.hypot((seg[i][0]-seg[i-1][0])*KX,(seg[i][1]-seg[i-1][1])*KY))
def deslocado(i,d):
    a=seg[max(0,i-4)]; b=seg[min(len(seg)-1,i+4)]
    tx,ty=(b[0]-a[0])*KX,(b[1]-a[1])*KY; n=math.hypot(tx,ty) or 1; nx,ny=-ty/n,tx/n
    if ny<0: nx,ny=-nx,-ny
    return [r6((seg[i][0]+nx*d/KX,seg[i][1]+ny*d/KY))]
def lente(pts,wmax,op):
    n=len(pts); esq=[];dr=[]
    for i,q in enumerate(pts):
        a_=pts[max(0,i-1)]; b_=pts[min(n-1,i+1)]; tx,ty=(b_[0]-a_[0])*KX,(b_[1]-a_[1])*KY; m=math.hypot(tx,ty) or 1; nx,ny=-ty/m,tx/m
        w=wmax*(math.sin(math.pi*(i+0.5)/n))**0.75
        esq.append((q[0]+nx*w/KX,q[1]+ny*w/KY)); dr.append((q[0]-nx*w/KX,q[1]-ny*w/KY))
    ring=esq+dr[::-1]; add("onda",{"type":"Polygon","coordinates":[[r6(q) for q in ring]+[r6(ring[0])]]},{"o":op})
nonda=0
for d in (7,16,27,40,56,76,98):
    pos=_rng.uniform(0,40)
    while pos<acum[-1]:
        ln=_rng.uniform(26,64); idx=[i for i in range(len(seg)) if pos<=acum[i]<=pos+ln]
        if len(idx)>=4:
            dd=d+_rng.uniform(-1.5,1.5)
            pts=[deslocado(i,dd)[0] for i in idx]; lente([tuple(q) for q in pts],_rng.uniform(0.9,1.5),0.8); nonda+=1
            k=len(idx)//4; sub=[deslocado(i,dd+3.2)[0] for i in idx[k:-k]]       # segunda crista, menor e mais clara
            if len(sub)>=3: lente([tuple(q) for q in sub],0.7,0.45)
        pos+=ln+_rng.uniform(30,80)
print("ondas:",nonda,"(trecho de costa de %.0f m)"%acum[-1])
# mar no lugar da faixa de areia que o OpenStreetMap deixa ao lado dos quebra-mares (da ponta até ~80% do comprimento)
for f in [f for f in out if f["properties"]["k"]=="espigao" and len(f["geometry"]["coordinates"])==2 and -38.5465<f["geometry"]["coordinates"][0][0]<-38.5405]:
    c=f["geometry"]["coordinates"]; L_=_densa([tuple(c[0]),tuple(c[1])],4.0); L_=L_[:int(len(L_)*(1.0 if c[0][0]>-38.5430 else 0.8))]
    leste=c[0][0]>-38.5430    # o espigão leste: mais mar do lado leste, pouco do lado do esporão
    faixa_geo(L_,30 if leste else 13,"#1f9fb0",True,13 if leste else 13)
chao_s([(800,150),(880,140),(890,330),(792,328),(786,300),(795,230)],"#1f9fb0",True)   # mar a leste do esporão (o OSM deixa areia ali)
# árvores e coqueiros na faixa de terra que acompanha a rua entre a cidade e a praia (da ponta NE do campo até um pouco depois da ponta NO)
vias3=[f for f in out if f["properties"]["k"]=="via" and f["properties"].get("c")==3 and f["geometry"]["type"]=="LineString"]
def _dist(f,g): return min(math.hypot((q[0]-g[0])*KX,(q[1]-g[1])*KY) for q in f["geometry"]["coordinates"])
Ga,Gb=ps((278,286)),ps((137,243))
anel=min(vias3,key=lambda f:_dist(f,Ga)+_dist(f,Gb))
R=_densa([tuple(q) for q in anel["geometry"]["coordinates"]],3.0)
fechado=R[0]==R[-1]
def _ix(g): return min(range(len(R)),key=lambda i:math.hypot((R[i][0]-g[0])*KX,(R[i][1]-g[1])*KY))
ia,ib=_ix(ps((318,332))),_ix(ps((125,250)))
def _sub(i,j,passo):
    out_=[]; k=i
    while True:
        out_.append(R[k])
        if k==j: break
        k=(k+passo)%len(R) if fechado else k+passo
        if not fechado and not (0<=k<len(R)): return None
        if len(out_)>len(R)+2: return None
    return out_
cand=[c_ for c_ in (_sub(ia,ib,1),_sub(ia,ib,-1)) if c_]
Mm=ps((200,262)); trecho=min(cand,key=lambda c_:min(math.hypot((q[0]-Mm[0])*KX,(q[1]-Mm[1])*KY) for q in c_))
Cc=ps((200,370))
_cc=[q for q in _densa(cadeia,6.0) if math.hypot((q[0]-Cc[0])*KX,(q[1]-Cc[1])*KY)<450]
def _dcosta(q): return min(math.hypot((q[0]-c_[0])*KX,(q[1]-c_[1])*KY) for c_ in _cc)
def fora(i,d):   # ponto ao lado do trecho, do lado de fora do campo (lado da praia)
    a_=trecho[max(0,i-2)]; b_=trecho[min(len(trecho)-1,i+2)]; dx,dy=(b_[0]-a_[0])*KX,(b_[1]-a_[1])*KY; m=math.hypot(dx,dy) or 1; nx,ny=-dy/m,dx/m
    q=trecho[i]
    if _dcosta((q[0]+nx*20/KX,q[1]+ny*20/KY))>_dcosta((q[0]-nx*20/KX,q[1]-ny*20/KY)): nx,ny=-nx,-ny   # sempre o lado da praia
    return (q[0]+nx*d/KX,q[1]+ny*d/KY)
print("faixa de árvores: %d pontos"%len(trecho))
def faixa_fora(d0,d1,cor):
    inn=[fora(i,d0) for i in range(len(trecho))]; ext=[fora(i,d1) for i in range(len(trecho))]
    ring=inn+ext[::-1]; add("chao",{"type":"Polygon","coordinates":[[r6(q) for q in ring]+[r6(ring[0])]]},{"cor":cor,"suave":1})
faixa_fora(6,18,"#c9a572"); faixa_fora(9,14,"#b98f62")
i=0
while i<len(trecho):
    c_=fora(i,_rng.uniform(8,16))
    if _rng.random()<0.45: palma(c_)
    else: arvore_larga(c_)
    i+=max(1,int(_rng.uniform(1.0,2.2)))      # a cada 3 a 7 m; sem problema se ficarem juntas
for q in ((200,448),(246,478),(172,466)): arvore_larga(pg(q))
# caixa d'água ("Bingolão"): cilindro cinza barrento, com pichação branca/azul e manchas
TC=ps(TQ); RT=19.0; HT=100.0; F=HT/24.0; T=1.6     # F: escala das alturas; T: espessura da pichação
def setor(c,r0,r1,a0,a1,h0,h1,cor,n=10):
    ang=[math.radians(a0+(a1-a0)*i/n) for i in range(n+1)]
    ext=[(c[0]+r1*math.cos(a)/KX,c[1]+r1*math.sin(a)/KY) for a in ang]
    inn=[(c[0]+r0*math.cos(a)/KX,c[1]+r0*math.sin(a)/KY) for a in reversed(ang)]
    poligono(ext+inn,h1*F,h0*F,cor)
poligono(circ_m(TC,RT,32),HT,0,"#8f8c80")
setor(TC,RT-0.05,RT+0.2*T,0,360,0,3.2,"#6f6a58",32)            # base enlameada
setor(TC,RT-0.05,RT+0.2*T,0,360,21.6,24.0,"#5f5d58",32)        # borda do topo
setor(TC,RT-0.05,RT+0.3*T,300,338,3.4,7.0,"#3d6fb0")           # mancha azul
setor(TC,RT-0.05,RT+0.3*T,205,250,16.5,21.0,"#35332f")         # mancha escura no alto
setor(TC,RT-0.05,RT+0.35*T,238,302,8.6,11.2,"#f1efe8",14)      # pichação (faixa branca)
setor(TC,RT-0.05,RT+0.35*T,252,292,12.0,13.6,"#f1efe8",10)
setor(TC,RT-0.05,RT+0.35*T,246,262,5.0,7.6,"#e7e4da",4); setor(TC,RT-0.05,RT+0.35*T,274,288,5.0,7.6,"#e7e4da",4)

# ---------------------------------------------------------------------------------------
# (g) Paróquia Nossa Senhora das Graças: casas e telhados refeitos a partir do satélite (norte para cima, girado ~6,5°)
PIN=(-38.551330,-3.710877); _S=0.096; _th=math.radians(6.5)
def pq(q):   # pixel da captura de satélite (720 px de largura) -> [lng, lat]
    x=(q[0]-440)*_S; y=-(q[1]-380)*_S
    return (PIN[0]+(x*math.cos(_th)+y*math.sin(_th))/KX, PIN[1]+(-x*math.sin(_th)+y*math.cos(_th))/KY)
_zona=[pq(q) for q in [(-60,-40),(780,-40),(780,1290),(-60,1290)]]
_n0=len(out)
out[:]=[f for f in out if not (f["properties"]["k"]=="pred" and "cor" not in f["properties"] and "b" not in f["properties"] and dentro_poly(centroid(f["geometry"]["coordinates"][0]),_zona))]
print("prédios do OSM removidos na área da Paróquia:",_n0-len(out))
def pb(pts,h,cor,b=0): poligono([pq(q) for q in pts],h,b,cor)
def pchao(pts,cor): add("chao",{"type":"Polygon","coordinates":[[r6(pq(q)) for q in pts]+[r6(pq(pts[0]))]]},{"cor":cor})
pchao([(205,345),(410,398),(412,520),(215,505)],"#4a4a4d")
pb([(215,372),(402,402),(402,500),(240,470)],3.5,"#8f949b",3.1)
pb([(118,535),(205,560),(358,605),(352,870),(318,925),(225,940),(95,930),(75,835),(95,758),(110,742)],9,"#bfc4ca")
pb([(118,535),(205,560),(185,700),(110,742)],9.3,"#8c9197",8.9)
pb([(240,630),(285,640),(200,845),(175,832)],9.5,"#3b4f7a",9.1)
pb([(95,935),(225,950),(222,1005),(120,1040),(95,990)],5,"#6b7076")
pb([(500,437),(682,497),(548,862),(375,812)],7,"#b4bbc3")
pb([(540,470),(660,515),(545,830),(420,790)],7.3,"#c9cfd6",7)
_LAR=["#c96a3d","#d07a4a","#b95a33","#c4663a"]
for i,pts in enumerate([
  [(0,515),(50,540),(35,600),(0,610)],[(140,480),(195,500),(180,540),(135,528)],
  [(232,960),(290,950),(320,1000),(255,1065),(228,1030)],[(372,815),(432,838),(395,960),(318,1085),(288,1045),(340,935)],
  [(440,852),(525,880),(512,1000),(442,1150),(380,1092),(413,960)],[(625,610),(700,520),(720,545),(720,730),(640,850),(572,830),(600,720)],
  [(540,1000),(610,1005),(618,1130),(528,1140)],[(640,925),(720,940),(720,1100),(630,1095)],
  [(185,130),(262,150),(250,215),(190,200)],[(380,95),(470,110),(455,200),(390,190)],[(520,40),(610,60),(600,230),(520,210)],
  [(600,150),(720,110),(720,260),(640,280)],[(0,1110),(90,1090),(110,1250),(0,1250)],[(130,1170),(300,1120),(330,1250),(140,1250)]]):
    pb(pts,3.6,_LAR[i%4])
pb([(0,300),(110,325),(95,400),(0,380)],3.2,"#7a6f69")
for c in [(450,435),(585,950),(520,960)]: arvore_larga(pq(c))
print("Bingolão (lng, lat):",[round(v,7) for v in TC])
print(cont)
fc={"type":"FeatureCollection","features":out}
SAIDA = os.path.join(RAIZ, "public/dados/pirambu.geojson")
os.makedirs(os.path.dirname(SAIDA), exist_ok=True)
json.dump(fc, open(SAIDA, "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
print("gravado em", SAIDA, round(os.path.getsize(SAIDA) / 1e6, 2), "MB")
