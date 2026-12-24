# Ricalco dei Giardini: pavimento (floor) meno ostacoli (block), in pixel anteprima 1280x720. Uso: python3 tools/ricalca.py (serve opencv)
import json,subprocess,numpy as np,cv2
def R(a,b,c,d): return [(a,b),(c,b),(c,d),(a,d)]
def lab(s,x0): return [R(a/1.62+x0,b/1.62,c/1.62+x0,d/1.62) for a,b,c,d in s]
L=[(420,110,720,215),(650,150,722,440),(720,110,1000,200),(930,110,1003,515),(855,265,935,320),(80,170,155,430),(80,370,300,430),(0,425,808,515),
(85,605,215,778),(180,605,230,715),(290,558,465,650),(290,558,358,778),(245,695,358,778),(553,560,1003,655),(553,560,640,700),(525,695,735,775),(930,560,1003,845),(620,620,730,700),(795,695,862,890),
(85,815,150,1075),(85,870,218,960),(213,812,355,890),(285,812,355,1075),(222,1000,355,1075),(85,1000,200,1075),(427,770,515,1070),(490,815,580,885),(427,995,575,1070),(575,885,725,975),(575,885,660,1070),(575,995,940,1070),(650,820,862,890),(800,870,1003,955),
(262,232,386,325),(152,145,218,190),(218,338,283,372),(427,333,495,378),(448,700,475,745),(955,1010,990,1075)]
M=[(38,112,105,325),(38,112,245,150),(185,112,245,250),(245,112,500,150),(485,130,552,395),(500,110,930,150),(695,0,765,150),(865,110,930,260),(625,240,1036,290),(625,240,690,515),(190,230,310,350),(250,245,410,300),(250,300,312,455),(150,420,245,515),(175,360,250,425),(370,250,412,500),(370,430,552,510),(33,352,120,515),
(762,425,935,510),(862,370,935,430),(930,310,1000,375),(38,560,325,648),(38,560,108,955),(367,560,700,648),(620,560,935,615),(620,600,770,775),(860,600,935,775),(770,690,860,775),(175,692,558,780),(175,692,248,955),(315,822,625,885),(315,822,400,955),(500,860,625,955),(380,930,550,990),(315,990,455,1080),(620,815,930,905),(860,905,935,1080),(38,995,250,1080),(638,960,730,1035)]
def E(x,y,a,b): return [(x+a*np.cos(t),y+b*np.sin(t)) for t in np.linspace(0,6.28,16)]
# exits: destinazione -> (x, y dell'uscita, x, y di arrivo quando si viene da lì)
Z={
'ingresso_giardino':dict(floor=[R(362,432,915,545),R(135,505,362,600),R(915,505,1140,600),R(565,540,712,720),R(345,535,362,600),R(915,535,932,600)],
  block=[R(135,430,300,505),R(990,430,1140,505),E(330,470,42,30),E(940,465,45,32),E(475,650,16,12),E(802,650,16,12)],
  exits={'via_reale':(640,440,640,475),'foresta_pt2':(640,690,640,625)}),
'via_reale':dict(floor=[R(515,0,765,110),R(508,100,775,720),R(390,322,510,455),R(185,310,392,458),R(212,255,272,312),R(195,455,262,505),R(22,303,190,462),R(773,322,928,455),R(926,303,1270,318),R(926,443,1270,460),R(1082,303,1103,460)],
  block=[R(20,318,188,445),R(505,640,532,720),R(752,640,778,720)],
  exits={'ingresso_giardino':(640,75,640,125),'giardini_centro':(640,695,640,640)}),
'giardini_centro':dict(floor=[[(385,255),(895,255),(940,290),(940,575),(345,575),(345,290)],R(573,190,708,258),R(10,368,348,433),R(935,368,1270,433)],
  block=[E(450,300,52,36),E(826,300,52,36),E(356,545,24,18),E(527,545,24,18),E(757,545,24,18),E(918,545,24,18)],
  exits={'labirinto':(30,400,85,400),'cupola_di_vetro':(1250,400,1195,400),'via_reale':(640,565,640,520)}),
'labirinto':dict(floor=[R(21,43,1257,691),R(620,685,662,720)],block=lab(L,0)+lab(M,640),exits={'giardini_centro':(640,700,640,665)}),
'stanza_portale_uno':dict(floor=[[(150,430),(190,300),(270,285),(400,222),(520,208),(760,208),(880,222),(1010,285),(1090,300),(1130,430),(1005,560),(750,622),(710,640),(710,692),(578,692),(578,640),(530,622),(275,560)]],
  block=[[(495,478),(522,448),(758,448),(798,478)],[(388,466),(425,440),(468,432),(470,452),(445,482),(542,532),(545,546),(495,545),(400,500)],[(892,466),(855,440),(812,432),(810,452),(835,482),(742,532),(739,546),(785,545),(880,500)],R(188,345,268,380),R(1012,345,1092,380)],
  occ=[(478,[(478,350),(495,270),(560,205),(642,175),(725,205),(795,270),(815,350),(790,435),(798,478),(495,478),(500,435)])],
  portal=(640,505),exits={'cupola_di_vetro':(640,678,640,600)}),
'ultimo_portale':dict(floor=[[(375,385),(400,345),(465,290),(815,290),(880,345),(905,385),(890,445),(840,510),(760,540),(695,552),(695,700),(585,700),(585,552),(520,540),(440,510),(390,445)]],
  block=[[(468,372),(600,395),(600,432),(540,442),(470,418)],[(690,395),(812,372),(810,418),(740,442),(690,432)],R(598,370,692,398)],
  occ=[(430,[(465,300),(490,205),(560,145),(637,128),(715,145),(785,205),(815,300),(805,400),(745,430),(700,420),(722,300),(695,235),(640,212),(585,235),(558,300),(580,420),(535,430),(475,400)])],
  portal=(640,445),exits={'via_del_cristallo':(640,678,640,600)}),
'foresta_pt1':dict(floor=[[(0,320),(60,270),(100,210),(200,165),(290,150),(330,175),(420,150),(470,110),(500,40),(580,40),(560,130),(600,140),(900,150),(960,185),(1060,205),(1150,265),(1280,320),(1280,385),(1180,375),(1100,360),(1085,430),(1120,520),(1040,520),(1000,580),(940,545),(860,540),(800,575),(740,590),(690,640),(600,660),(600,720),(500,720),(500,610),(430,590),(380,520),(390,450),(340,415),(250,420),(190,470),(110,500),(40,470),(0,390)]],
  block=[[(575,230),(660,200),(830,200),(870,300),(850,390),(760,420),(700,440),(620,425),(585,370)],E(425,420,36,22),E(958,508,15,18),E(1068,394,28,10)],
  occ=[(425,[(550,190),(645,150),(650,60),(790,45),(800,150),(880,190),(865,300),(850,390),(700,440),(585,370),(570,260)])],
  exits={'santuario':(30,355,90,350),'foresta_pt2':(1250,350,1190,345)}),
'foresta_pt2':dict(floor=[[(0,320),(120,315),(170,300),(260,290),(310,230),(330,140),(370,95),(460,95),(470,170),(520,260),(600,280),(690,275),(760,235),(900,225),(940,150),(1010,150),(1040,230),(1060,290),(1170,320),(1280,320),(1280,420),(1160,420),(1000,425),(900,470),(830,540),(780,590),(720,640),(640,640),(600,590),(520,560),(430,500),(330,430),(260,405),(120,420),(0,420)]],
  block=[[(840,300),(870,265),(930,262),(980,310),(965,380),(900,400),(850,370)],E(695,515,68,48)],
  exits={'ingresso_giardino':(30,368,90,368),'foresta_pt1':(1250,368,1190,368)}),
'cupola_di_vetro':dict(floor=[[(225,130),(410,80),(560,70),(575,0),(710,0),(725,70),(890,80),(1060,150),(1165,250),(1200,355),(1170,480),(1060,590),(880,660),(730,680),(730,700),(550,700),(550,680),(400,660),(230,590),(115,480),(80,355),(115,245)]],
  block=[R(362,135,545,188),R(737,135,915,188),R(372,482,478,522),R(398,535,515,574),R(805,482,912,522),R(763,535,885,574),R(398,634,498,672),R(786,630,878,668),E(520,645,18,16),E(756,645,18,16),E(527,564,13,12),E(749,564,13,12),[(188,190),(250,195),(345,242),(300,250),(230,215)],E(262,495,30,44),E(1010,605,28,40)],
  exits={'giardini_centro':(640,75,640,125),'stanza_portale_uno':(640,682,640,620)}),
'reame_di_cristallo':dict(floor=[[(575,174),(705,174),(705,192),(690,196),(684,218),(664,232),(620,232),(600,218),(594,196),(575,192)],R(622,220,662,312),E(640,340,52,40),R(480,320,800,357),[(362,328),(385,305),(465,305),(485,320),(485,357),(436,373),(388,373),(372,350)],R(798,308,890,362),R(620,370,666,468),[(598,462),(682,462),(762,522),(766,570),(745,610),(676,632),(604,632),(535,610),(515,570),(518,522)],R(385,527,520,564),R(760,527,905,564),[(265,495),(345,495),(386,526),(386,565),(345,596),(270,596),(238,565),(238,526)],[(930,495),(1008,495),(1043,526),(1043,565),(1008,596),(930,596),(898,565),(898,526)],R(606,625,676,710),
  # scale e macerie dall'ottagono in alto a sinistra verso la pedana sinistra, scale delle pedane, scale diagonali
  R(388,372,434,444),[(345,455),(395,440),(440,452),(392,498),(372,500),(340,490),(330,478)],R(268,596,344,684),R(954,596,1014,684),
  [(255,240),(300,212),(332,222),(352,258),(345,282),(300,264)],[(312,262),(352,262),(370,285),(392,336),(350,336),(316,292)],
  [(868,334),(900,322),(930,296),(1010,262),(1030,236),(990,226),(950,240),(930,262),(895,300)]],
  block=[],exits={'stanza_portale_uno':(640,181,640,212),'via_del_cristallo':(640,690,640,630)}),
'via_del_cristallo':dict(floor=[[(232,213),(300,192),(336,226),(390,270),(412,292),(402,328),(362,316),(300,300),(246,262)],[(402,294),(610,336),(596,368),(402,328)],
  [(598,330),(665,300),(690,268),(733,268),(733,320),(690,350),(640,405),(598,465),(545,560),(555,640),(525,698),(418,698),(418,582),(488,532),(590,368)],[(660,355),(700,362),(800,383),(900,418),(960,430),(1010,436),(1090,450),(1130,470),(1176,500),(1176,545),(1150,548),(1060,540),(990,515),(900,480),(800,442),(690,410),(660,395)]],
  block=[],occ=[],exits={'reame_di_cristallo':(268,222,308,250),'ultimo_portale':(1150,517,1095,502)}),
'stanza_pre_regina_rose':dict(floor=[R(230,172,1042,568),R(586,40,696,180),R(562,560,718,710)],
  block=[E(640,368,76,66),[(305,160),(350,150),(400,218),(362,238)],E(245,185,22,16),E(1022,190,26,20),E(243,345,38,34)],
  exits={'arena_boss_regina_rose':(640,60,640,120),'ultimo_portale':(640,682,640,625)}),
'arena_boss_regina_rose':dict(floor=[[(285,300),(350,252),(440,217),(530,200),(560,192),(720,192),(800,222),(900,252),(975,298),(1005,345),(1018,400),(1015,470),(1005,530),(985,565),(940,600),(880,632),(810,655),(740,672),(700,682),(580,682),(520,672),(430,652),(335,630),(275,592),(238,540),(232,470),(238,400),(252,335)]],
  block=[R(598,150,684,228),E(1030,452,16,42),E(776,672,11,10),E(525,680,11,10),E(976,288,11,12)],exits={'stanza_pre_regina_rose':(640,678,640,620)})}


js="const fs=require('fs'),vm=require('vm');const s=['core/Utils','core/Collide','data/lore','data/world','data/palazzo'].map(f=>fs.readFileSync('js/'+f+'.js','utf8')).join('\\n;')+';this.W=WORLD_ZONES';const c={};c.window=c;vm.runInNewContext(s,c);console.log(JSON.stringify(c.W))"
W=json.loads(subprocess.check_output(['node','-e',js]))
T_ENEMY = {  # nemici definitivi dei Giardini (stili in js/entities/RoseFoes.js)
  'lupo': dict(name='Lupo di Cristallo', hp=62, souls=24, style='rose_wolf', sprite='lupo', color='#cfd8dc', r=17, speed=150, sightRange=380),
  'druido': dict(name='Druido delle Rose', hp=78, souls=30, style='rose_druid', sprite='druido', color='#c2185b', r=18, speed=85, sightRange=430),
  'cavaliere': dict(name='Cavaliere delle Rose', hp=135, souls=46, style='rose_knight', sprite='cavaliere', color='#8e0f2a', r=20, speed=78, sightRange=320, armor=0.3)}
ENEMIES = {  # zona: (tipo, x, y) in pixel anteprima 1280x720
  'ingresso_giardino': [('cavaliere', 700, 490)], 'via_reale': [('cavaliere', 600, 430)], 'giardini_centro': [('cavaliere', 480, 440), ('cavaliere', 800, 440)],
  'labirinto': [('cavaliere', 300, 190), ('druido', 960, 330)], 'cupola_di_vetro': [('lupo', 420, 330), ('lupo', 860, 380)],
  'foresta_pt1': [('druido', 320, 330), ('druido', 980, 470)], 'foresta_pt2': [('druido', 400, 390), ('lupo', 620, 340), ('lupo', 760, 360)],
  'via_del_cristallo': [('druido', 650, 390)], 'reame_di_cristallo': [('cavaliere', 640, 560)]}
ZEXTRA={'reame_di_cristallo':{'playerScale':0.8}}; FIGHT_COL={'arena_boss_regina_rose'}
DEPTH={'ingresso_giardino':[(462,595,488,660),(790,595,816,660)],'via_reale':[(505,610,535,720),(750,610,780,720)],
'giardini_centro':[(432,245,468,332),(808,245,844,332),(340,462,376,562),(510,462,546,562),(740,462,776,562),(902,462,936,562),(100,320,142,448),(1160,320,1202,448)],
'labirinto':[(275,430,296,462),(590,620,613,665)],'stanza_portale_uno':[(186,100,268,380),(1012,100,1094,380),(533,530,578,690),(708,530,753,690)],
'ultimo_portale':[(534,526,562,600),(713,526,741,600)],'stanza_pre_regina_rose':[(600,290,682,420),(306,148,398,236)],
'arena_boss_regina_rose':[(600,90,682,227),(1010,408,1046,497)],'foresta_pt1':[(565,40,885,430),(1092,350,1230,520)],'foresta_pt2':[(840,255,982,402)]}
import cv2 as _c
def sil(img,r,hard=False):
    x0,y0,x1,y1=r; m=max(10,int(.2*max(x1-x0,y1-y0))); X0,Y0,X1,Y1=max(0,x0-m),max(0,y0-m),min(1280,x1+m),min(720,y1+m)
    crop=np.ascontiguousarray(img[Y0:Y1,X0:X1]); mk=np.zeros(crop.shape[:2],np.uint8)+_c.GC_BGD
    mk[y0-Y0:y1-Y0,x0-X0:x1-X0]=_c.GC_PR_FGD; dx,dy=int((x1-x0)*.28),int((y1-y0)*.2); mk[y0-Y0+dy:y1-Y0-dy,x0-X0+dx:x1-X0-dx]=_c.GC_FGD
    _c.grabCut(crop,mk,None,np.zeros((1,65)),np.zeros((1,65)),6,_c.GC_INIT_WITH_MASK)
    f=np.isin(mk,(_c.GC_FGD,_c.GC_PR_FGD)).astype(np.uint8); f=_c.dilate(_c.morphologyEx(f,_c.MORPH_OPEN,np.ones((3,3),np.uint8)),np.ones((5,5),np.uint8))
    cs,_=_c.findContours(f,_c.RETR_EXTERNAL,_c.CHAIN_APPROX_SIMPLE)
    if not cs: return R(*r)
    c=max(cs,key=_c.contourArea)
    if not hard:   # inviluppo + fascia dello zoccolo, così l'oggetto è coperto per intero (statue e pilastri senza tagli)
        mm=np.zeros((720,1280),np.uint8); _c.fillPoly(mm,[c.reshape(-1,2)],255)
        if y1-y0>=70: mm[max(0,y1-40):y1,x0+3:x1-3]=255
        cc,_=_c.findContours(mm,_c.RETR_EXTERNAL,_c.CHAIN_APPROX_SIMPLE); c=_c.convexHull(max(cc,key=_c.contourArea))
    if _c.contourArea(c)<.2*(x1-x0)*(y1-y0): return R(*r)
    return [(int(q[0][0])+X0,int(q[0][1])+Y0) for q in _c.approxPolyDP(c,1.5,True)]
def ring(cx,cy,ox,oy,ix,iy,n=40): # anello: ellisse esterna, taglio, ellisse interna al contrario
    t=np.linspace(0,6.2832,n,endpoint=False); o=[(cx+ox*np.cos(a),cy+oy*np.sin(a)) for a in t]; i=[(cx+ix*np.cos(a),cy+iy*np.sin(a)) for a in t[::-1]]
    return o+[o[0]]+[i[-1]]+i
IMG={}
for k,v in DEPTH.items():
    im=IMG.setdefault(k,np.asarray(__import__('PIL.Image',fromlist=['x']).open(f'assets/backgrounds/{k}.jpg').convert('RGB').resize((1280,720))))
    Z[k]['occ']=[o for o in Z[k].get('occ',[]) if o[0]==-1]+[(d,sil(im,(a,b,c,d),hard=k.startswith('foresta')),0.97) for a,b,c,d in v]
RING={'stanza_portale_uno':(478,ring(646,330,168,150,140,122)),'ultimo_portale':(430,ring(640,285,176,158,122,118))}
for k,(b,pl) in RING.items(): Z[k]['occ']=[(b,pl,0.9)]+Z[k]['occ']
S=lambda p:[round(p[0]*1.5),round(p[1]*1.5)]
arr={(z,t):S(v[2:]) for z,d in Z.items() for t,v in d['exits'].items()}
for zid,z in W.items():
    touched=False
    for e in z.get('exits',[]):
        if (e['to'],zid) in arr: e['sx'],e['sy']=arr[(e['to'],zid)]; touched=True
    q=z.get('portal')
    if q and (q['to'],zid) in arr: q['sx'],q['sy']=arr[(q['to'],zid)]; touched=True
    if zid not in Z:
        if touched: json.dump({'id':zid,'exits':z['exits'],**({'portal':z['portal']} if z.get('portal') else {})},open(f'data/zones/{zid}.json','w'))
        continue
    d=Z[zid]; m=np.zeros((720,1280),np.uint8)
    z['enemies']=[e for e in z.get('enemies',[]) if not str(e.get('style','')).startswith('rose_')]+[dict(T_ENEMY[k],x=px*1.5,y=py*1.5) for k,px,py in ENEMIES.get(zid,[])]
    for key,v in (('floor',255),('block',0)):
        for p in d[key]: cv2.fillPoly(m,[np.array(p).round().astype(np.int32)],v)
    cs,h=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_SIMPLE)
    top=max((i for i in range(len(cs)) if h[0][i][3]<0),key=lambda i:cv2.contourArea(cs[i]))
    poly=lambda c:[S(q[0]) for q in cv2.approxPolyDP(c,1.2,True)]
    for e in z['exits']:
        x,y=d['exits'][e['to']][:2]; e['x'],e['y']=S((x,y)); e['r']=48
    free=np.argwhere(cv2.erode(m,np.ones((25,25),np.uint8)))
    for o in z.get('enemies',[])+z.get('chests',[]):
        q=free[np.argmin(((free-[o['y']/1.5,o['x']/1.5])**2).sum(1))]; o['x'],o['y']=S((q[1],q[0]))
    occ=[[round(o['b']),[[round(a),round(b)] for a,b in o['poly']],o['a']] for o in z['col']['occ']]
    sx,sy=arr[(zid,next(iter(d['exits'])))]
    if 'occ' in d: occ=[[S((0,o[0]))[1],[S(q) for q in o[1]],o[2] if len(o)>2 else 0.45] for o in d['occ']]
    extra=dict(ZEXTRA.get(zid,{}))
    if 'portal' in d:
        x,y=S(d['portal']); extra['portal']=dict(z['portal'],x=x,y=y,r=60)
    json.dump({**extra,'id':zid,'col':{**({'fight':True} if zid in FIGHT_COL else {}),'outer':poly(cs[top]),'polys':[poly(c) for i,c in enumerate(cs) if h[0][i][3]==top],'caps':[],'occ':occ},
      'exits':z['exits'],'enemies':z['enemies'],'chests':z['chests'],'bonfire':{'x':sx,'y':sy-65,'name':z['name'],'hidden':True}},open(f'data/zones/{zid}.json','w'))
