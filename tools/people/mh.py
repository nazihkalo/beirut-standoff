exec(open('BUILD/work/old_head.py').read())
import cv2
MH='BUILD/dl/mh/'; SY=MH+'sys/'; Q=bodies['m']['M']
def obj(f):
    V=[];T=[];F=[];g='';GR={}
    for l in open(f,errors='ignore'):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('vt '): T.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('g '): g=l.split()[1]
        elif l.startswith('f '): 
            c=[tuple(int(y)-1 if y else 0 for y in (x.split('/')+[''])[:2]) for x in l.split()[1:]]; GR.setdefault(g,[]).append(len(F)); F.append(c)
    return np.array(V),np.array(T) if T else np.zeros((1,2)),F,GR
BV,BT,BF,BG=obj(MH+'src/base.obj'); SK=json.load(open(MH+'src/default.mhskel')); WT=json.load(open(MH+'src/default_weights.mhw'))['weights']; print('groups',[(g,len(f)) for g,f in BG.items() if not g.startswith('joint')])
SB=list(SK['bones']); SI={b:i for i,b in enumerate(SB)}; W0=np.zeros((len(BV),len(SB)))
for b,l in WT.items():
    for v,x in l: W0[v,SI[b]]=x
print('unweighted',(W0.sum(1)<1e-3).sum()); W0[W0.sum(1)<1e-3,SI['root']]=1; W0/=W0.sum(1,keepdims=True)
def tgt(f):
    if f.startswith('+'): return tgt('../src2/'+f[1:])
    d=np.zeros_like(BV)
    for l in open(MH+'src/'+f+'.target'):
        if l[0]!='#' and l.strip(): a=l.split(); d[int(a[0])]=[float(x) for x in a[1:4]]
    return d
_t={}
def T_(f):
    if f not in _t: _t[f]=tgt(f)
    return _t[f]
def morph(sex,age,muscle,weight,face=None):
    s={'m':'male','f':'female'}[sex]; v=BV.copy()
    for a,k in(('young',1-age),('old',age)):
        if k<=0: continue
        v+=k*(T_(f'caucasian-{s}-{a}')+.6*T_(f'{s}-{a}-averagemuscle-averageweight-idealproportions'))
        lo=max(0,-weight); hi=max(0,weight)
        for mu,mk in(('averagemuscle',muscle),('minmuscle',1-muscle)):
            for w,wk in(('average',1-lo-hi),('min',lo),('max',hi)):
                if mk*wk>0: v+=k*mk*wk*T_(f'universal-{s}-{a}-{mu}-{w}weight')
    if face:
        s={'m':'male','f':'female'}[sex]
        for k,x in face.items():
            if k in('african','asian'):
                for a,g in(('young',1-age),('old',age)): v+=x*g*(T_(f'+macrodetails_{k}-{s}-{a}')-T_(f'caucasian-{s}-{a}'))
            elif k=='smile': v+=x*T_('+expression_units_caucasian_mouth-corner-puller')
            elif k in('extern','inner'): v+=x*(T_(f'+expression_units_caucasian_eyebrows-left-{k}-up')+T_(f'+expression_units_caucasian_eyebrows-right-{k}-up'))
            else: v+=x*T_('+'+k)
    return v
def jt(v,b,e='head'): return v[SK['joints'][SK['bones'][b][e]]].mean(0)
def u(a): return a/np.linalg.norm(a)
def rotab(a,b):
    a=u(a);b=u(b);c=np.cross(a,b);d=a@b; K=np.array([[0,-c[2],c[1]],[c[2],0,-c[0]],[-c[1],c[0],0]]); return np.eye(3)+K+K@K/(1+d)
def axr(ax,t): ax=u(ax); K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]); return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def bmap(b):
    s=b[-1].lower() if b[-2:] in('.L','.R') else ''; n=b[:-2] if s else b
    if n in('root','pelvis','spine05'): return 'pelvis'
    if n in('spine04',): return 'spine_01'
    if n=='spine03': return 'spine_02'
    if n in('spine02','spine01','breast'): return 'spine_03'
    if n.startswith('neck'): return 'neck_01'
    if n in('clavicle','shoulder01'): return 'clavicle_'+s
    for a,c in(('upperarm','upperarm_'),('lowerarm','lowerarm_'),('wrist','hand_'),('metacarpal','hand_'),('finger','hand_'),('upperleg','thigh_'),('lowerleg','calf_'),('foot','foot_'),('toe','ball_')):
        if n.startswith(a): return c+s
    return 'Head'
MAP=np.array([BI[bmap(b)] for b in SB])
gm,_,_=load(B+'Base Characters/Godot - UE/Superhero_Male_FullBody.gltf'); QM=globals_({k:v for k,v in rest(gm).items() if k in set(gm.names[x] for x in gm.j['skins'][0]['joints'])})
def pose(v):
    """T-pose in the motion rig's axes: returns a function posing (points, weights over MH bones) and the 23 joints"""
    H={b:jt(v,b) for b in SB}; R={};N={}; qp=lambda n:QM[n][:3,3]
    def par(b): return SK['bones'][b]['parent']
    for s,S in(('l','L'),('r','R')):
        ua=rotab(H['lowerarm01.'+S]-H['upperarm01.'+S],qp('lowerarm_'+s)-qp('upperarm_'+s)); la=rotab(H['wrist.'+S]-H['lowerarm01.'+S],qp('hand_'+s)-qp('lowerarm_'+s))
        def fr(f,w): x=u(f); z=u(np.cross(x,w)); return np.stack([x,z,np.cross(x,z)],1)
        hm=fr((H['finger3-1.'+S]-H['wrist.'+S]),H['finger5-1.'+S]-H['finger2-1.'+S]); hq=fr(qp('middle_01_'+s)-qp('hand_'+s),qp('pinky_01_'+s)-qp('index_01_'+s)); hr=hq@hm.T
        ax=u(qp('hand_'+s)-qp('lowerarm_'+s)); d=hr@la.T; # twist of the hand relative to the forearm
        q=np.array([d[2,1]-d[1,2],d[0,2]-d[2,0],d[1,0]-d[0,1]]); tw=2*np.arctan2(q@ax/ (2*np.sqrt(max(1e-6,1+np.trace(d)))),np.sqrt(max(1e-6,1+np.trace(d)))/2)
        R.update({'upperarm01.'+S:ua,'upperarm02.'+S:axr(ax,tw*.15)@ua,'lowerarm01.'+S:axr(ax,tw*.35)@la,'lowerarm02.'+S:axr(ax,tw*.75)@la,'wrist.'+S:hr})
        cur=u(qp('pinky_01_'+s)-qp('index_01_'+s)); sg=1 if (axr(cur,.5)@ax)[1]<0 else -1
        for f in range(2,6):
            for k in range(1,4): R[f'finger{f}-{k}.{S}']=axr(cur,sg*(.22+.05*f)*k*.95)@hr
        for k in range(1,4): R[f'finger1-{k}.{S}']=axr(cur,sg*.16*k)@hr
        th=rotab(H['lowerleg01.'+S]-H['upperleg01.'+S],qp('calf_'+s)-qp('thigh_'+s)); ca=rotab(H['foot.'+S]-H['lowerleg01.'+S],np.array([0,-1,0])); fv=H['toe3-1.'+S]-H['foot.'+S]; fv=fv*[1,0,1]; ft=rotab(fv,np.array([.06 if s=='l' else -.06,0,1]))
        R.update({'upperleg01.'+S:th,'upperleg02.'+S:th,'lowerleg01.'+S:ca,'lowerleg02.'+S:ca,'foot.'+S:ft})
    def go(b):
        if b in N: return
        p=par(b)
        if p is None: N[b]=H[b]; R.setdefault(b,np.eye(3)); return
        go(p); R.setdefault(b,R[p]); N[b]=N[p]+R[p]@(H[b]-H[p])
    for b in SB: go(b)
    A_=np.stack([R[b] for b in SB]); t=np.stack([N[b]-R[b]@H[b] for b in SB])
    f=lambda x,w:np.einsum('vb,bij,vj->vi',w,A_,x)+w@t
    J={'root':np.zeros(3)}; 
    for n,b in(('spine_01','spine04'),('spine_02','spine03'),('spine_03','spine02'),('neck_01','neck01'),('Head','head')): J[n]=N[b]
    for s,S in(('l','L'),('r','R')):
        for n,b in(('clavicle','clavicle'),('upperarm','upperarm01'),('lowerarm','lowerarm01'),('hand','wrist'),('thigh','upperleg01'),('calf','lowerleg01'),('foot','foot'),('ball','toe3-1')): J[n+'_'+s]=N[b+'.'+S]
    J['pelvis']=(J['thigh_l']+J['thigh_r'])/2+[0,-.2,0]; return f,J
def tri(F): 
    o=[]
    for c in F:
        for k in range(1,len(c)-1): o.append((c[0],c[k],c[k+1]))
    return o
def mk(P,T,F,W,slot,layer,uvx=(0,0,1,1),N=None):
    """indexed mesh with one vertex per (position, uv)"""
    t=tri(F); ids={}; ix=[]
    for a in t:
        for c in a:
            if c not in ids: ids[c]=len(ids)
            ix.append(ids[c])
    k=np.array(list(ids)); i=np.array(ix).reshape(-1,3); p=P[k[:,0]]; uv=T[k[:,1]] if len(T)>1 else np.zeros((len(k),2)); uv=np.stack([uvx[0]+np.clip(uv[:,0],.002,.998)*uvx[2],uvx[1]+(1-np.clip(uv[:,1],.002,.998))*uvx[3]],1)
    inv=k[:,0]; _,inv=np.unique(inv,return_inverse=True)
    return dict(p=p,i=i,n=nrm(p,i,inv.ravel()),uv=uv,w=W[k[:,0]],s=np.full(len(k),slot,float),l=np.full(len(k),layer,float),b=np.zeros(len(k)),src=k[:,0])
def fit(path,v):
    d=os.path.dirname(path); of=None; sc={}; rows=[]; dele=[]; st=0
    for l in open(path,errors='ignore'):
        a=l.split()
        if not a or a[0][0]=='#': continue
        if a[0]=='obj_file': of=a[1]
        elif a[0][1:]=='_scale': sc[a[0][0]]=(int(a[1]),int(a[2]),float(a[3]))
        elif a[0]=='verts': st=1
        elif a[0]=='delete_verts': st=2
        elif st==1 and (a[0].lstrip('-').isdigit()): rows.append(a)
        elif st==1: continue
        elif st==2:
            x=' '.join(a).replace(' - ','-').split()
            for r in x:
                if '-' in r: q=r.split('-'); dele+=range(int(q[0]),int(q[1])+1)
                elif r.isdigit(): dele.append(int(r))
    S=np.array([abs(v[sc[c][0],k]-v[sc[c][1],k])/sc[c][2] if c in sc else 1 for k,c in enumerate('xyz')])
    idx=np.array([[int(r[0])]*3 if len(r)<6 else [int(x) for x in r[:3]] for r in rows]); wt=np.array([[1,0,0] if len(r)<6 else [float(x) for x in r[3:6]] for r in rows]); of_=np.array([[0,0,0] if len(r)<9 else [float(x) for x in r[6:9]] for r in rows])
    P=(v[idx]*wt[:,:,None]).sum(1)+of_*S; W=(W0[idx]*np.clip(wt,0,1)[:,:,None]).sum(1); W/=W.sum(1,keepdims=True)
    _,T,F,_=obj(d+'/'+of); return P[:],T,F[:],W,dele
def comps(n,F):
    p=list(range(n))
    def f(a):
        while p[a]!=a: p[a]=p[p[a]]; a=p[a]
        return a
    for c in F:
        for x in c[1:]: p[f(x[0])]=f(c[0][0])
    return np.array([f(a) for a in range(n)])
def split(P,F,hip):
    C=comps(len(P),F); used=sorted({f[0][0] for f in F}); cs=set(C[used]); top={c for c in cs if P[C==c][:,1].mean()>hip+.6}; low={c for c in cs-top if P[C==c][:,1].min()<hip-1}
    if top and low: return lambda f:C[f[0][0]] in top
    print('  one-piece, split by height',len(cs),len(top)); return lambda f:sum(P[x[0]][1] for x in f)/len(f)>hip+.8
# ---- texture layers
LAY=[];NLAY=[]; SZ=1024
def png(f,s=SZ): return Image.open(f).convert('RGBA').resize((s,s),Image.LANCZOS)
def fnd(d,k): return [d+'/'+x for x in sorted(os.listdir(d)) if k in x][0]
SKL={}
for k,n in dict(m='young_caucasian_male',mm='middleage_caucasian_male',mo='old_caucasian_male',f='young_caucasian_female',fm='middleage_caucasian_female',m2='young_caucasian_male2',f2='young_caucasian_female2').items(): SKL[k]=len(LAY); LAY.append(png(fnd(SY+'skins/'+n,'diffuse')))
def sheet(items):
    A=Image.new('RGBA',(SZ,SZ),(0,0,0,0))
    for j,f in enumerate(items): A.paste(png(f,SZ//2),((j%2)*SZ//2,(j//2)*SZ//2))
    LAY.append(A); return len(LAY)-1
q4=lambda j:((j%2)*.5,(j//2)*.5,.5,.5); SHO={}; HA={}; l=sheet([fnd(SY+'clothes/'+x,'diffuse') for x in('shoes01','shoes03','shoes05','shoes06')]); [SHO.update({x:(l,q4(j))}) for j,x in enumerate(('shoes01','shoes03','shoes05','shoes06'))]
for grp in(('short01','short02','short04','ponytail01'),('bob02','long01','braid01','short03')):
    l=sheet([fnd(SY+'hair/'+x,'diffuse') for x in grp]); [HA.update({x:(l,q4(j))}) for j,x in enumerate(grp)]
l=sheet([MH+'src/brown_eye.png',SY+'eyebrows/eyebrow009/eyebrow009.png',SY+'eyebrows/eyebrow010/eyebrow010.png',SY+'eyelashes/eyelashes01/eyelashes01.png']); EY=l
CLO={}
def cloth(n,retint):
    d=SY+'clothes/'+n; im=np.asarray(png(fnd(d,'diffuse'))).copy(); 
    try: ao=np.asarray(Image.open(fnd(d,'_ao')).convert('L').resize((SZ,SZ)))/255.; im[...,:3]=(im[...,:3]*(.35+.65*ao[...,None])).astype(np.uint8)
    except IndexError: pass
    v=morph(n[0],0,.6,0); P,T,F,W,_=fit(d+'/'+n+'.mhclo',v); hip=jt(v,'upperleg01.L')[1]; istop=split(P,F,hip)
    if retint:
        mask=np.zeros((SZ,SZ),np.uint8)
        for f in F:
            if istop(f): cv2.fillPoly(mask,[np.array([[T[c[1]][0]*SZ,(1-T[c[1]][1])*SZ] for c in f],np.int32)],255)
        rgb=im[...,:3]; hsv=cv2.cvtColor(rgb,cv2.COLOR_RGB2HSV).astype(int); m=mask>0
        if retint=='logo': h=np.median(hsv[m][:,0]); bad=m&((abs(hsv[...,0]-h)>14)|(hsv[...,1]<70)); 
        elif retint=='white': bad=m&(hsv[...,1]>45)
        else: bad=np.zeros_like(m)
        if bad.any(): rgb=cv2.inpaint(rgb,cv2.dilate(bad.astype(np.uint8)*255,np.ones((7,7))),5,cv2.INPAINT_TELEA)
        if retint=='white':
            rgb=rgb.copy()
            for x0,y0,x1,y1 in((150,80,400,235),(480,70,720,280)): m2=np.zeros((SZ,SZ),np.uint8); m2[y0:y1,x0:x1]=255; d_=cv2.absdiff(cv2.GaussianBlur(rgb,(0,0),2),cv2.GaussianBlur(rgb,(0,0),26)).max(2); m2[d_<4]=0; rgb=cv2.inpaint(rgb,cv2.dilate(m2,np.ones((9,9))),7,cv2.INPAINT_TELEA)
        L=rgb@np.array([.3,.59,.11]); L=np.clip(L/np.median(L[m])*150,0,255); mm=cv2.dilate(mask,np.ones((5,5)))>0; mf=(cv2.erode(mask,np.ones((13,13)))>0).astype(np.float32); Lb=cv2.GaussianBlur((L*mf).astype(np.float32),(0,0),9)/np.maximum(cv2.GaussianBlur(mf,(0,0),9),1e-3); me=(cv2.erode(mask,np.ones((5,5)))>0)&~((cv2.erode(mask,np.ones((25,25)))==0)&(L>cv2.GaussianBlur((L*mf).astype(np.float32),(0,0),9)/np.maximum(cv2.GaussianBlur(mf,(0,0),9),1e-3)*1.12)); mm=cv2.dilate(mask,np.ones((21,21)))>0; L=np.where(me,L,Lb); rgb=rgb.copy(); rgb[mm]=L[mm][:,None]; im[...,:3]=rgb; print(n,'inpainted',bad.sum(),m.sum())
    CLO[n]=(len(LAY),len(NLAY),bool(retint)); LAY.append(Image.fromarray(im)); nf=[x for x in os.listdir(d) if 'norm' in x.lower()]; NLAY.append(Image.open(d+'/'+nf[0]).convert('RGB').resize((512,512),Image.LANCZOS) if nf else Image.new('RGB',(512,512),(128,128,255)))
for n,r in(('male_casualsuit05',0),('male_casualsuit01','grey'),('male_elegantsuit01',0),('male_casualsuit04','logo'),('male_casualsuit02','logo'),('male_casualsuit06','white'),('male_casualsuit03',0),('female_casualsuit01','logo'),('female_elegantsuit01',0)): cloth(n,r)
def look(name,sex,skin,age,muscle,weight,clothes=None,hair=None,shoes='shoes01',brow=0,beard=0,veil=None,hat=None,size=1.76,face=None):
    ff={}
    for a,b in (face or {}).items(): c=a.split('_'); ff[a if len(c)==1 else c[0]+'_'+c[0]+'-'+'-'.join(c[1:])]=b
    face={**(dict(smile=.45,extern=.2) if sex=='m' else dict(smile=.35,inner=.45)),**ff}
    v=morph(sex,age,muscle,weight,face); f,J=pose(v); P=[]; dele=set(); hip=jt(v,'upperleg01.L')[1]; nk=jt(v,'neck01')[1]; hd=jt(v,'head')
    add=lambda V,T,F,W,slot,layer,uvx=(0,0,1,1): P.append(mk(V,T,F,W,slot,layer,uvx))
    if clothes:
        V,T,F,W,d=fit(SY+f'clothes/{clothes}/{clothes}.mhclo',v); istop=split(V,F,hip); l,nl,rt=CLO[clothes]
        ft=[x for x in F if istop(x)]; fb=[x for x in F if not istop(x)]
        dele|=set(d)
        if veil!='tunic' and ft: add(V,T,ft,W,1 if rt else 5,l)
        if fb: add(V,T,fb,W,2,l)
    if veil:
        g=[BF[x] for x in BG['helper-tights']]; keep=[]; ids={}; 
        lowy=hip-(1.6 if veil=='tunic' else .3); wr=abs(jt(v,'wrist.L')[0])
        inv=np.arange(len(v)); ti=np.array([[c[0] for c in a] for a in tri(g)]); s=smooth(v,ti,inv,5); N=nrm(s,ti,inv); s=s+N*(.22+.35*np.clip((nk-1.8-s[:,1])/2.5,0,1)*(np.abs(s[:,0])<2.0))[:,None]
        ank=jt(v,'foot.L')[1]; el=jt(v,'wrist.L'); 
        g=[c for c in g if all(s[x[0],1]>lowy or (abs(s[x[0],0])>2.3 and s[x[0],1]>hip-1.5) for x in c) and all(s[x[0],1]<nk+.35 for x in c) and all(abs(s[x[0],0])<abs(el[0])+.35 for x in c)]
        add(s,BT,g,W0,8,0)
        used={x[0] for c in g for x in c}; body=set(np.nonzero((np.abs(v[:,0])<abs(el[0])-.25)&(v[:,1]>(lowy+.3 if veil=='tunic' else hip-9))&(v[:,1]<nk))[0].tolist()); dele|=body
        if veil=='abaya':
            g=[BF[x] for x in BG['helper-skirt']]; s2=v.copy(); W2=W0.copy(); W2[:,[k for k,b in enumerate(SB) if BN[MAP[k]][:4] in('hand','lowe','uppe','clav')]]=0; W2[W2.sum(1)<1e-3,SI['spine05']]=1; W2/=W2.sum(1,keepdims=True); s2[:,2]*=1.0; add(s2,BT,g,W2,8,0); dele|=set(np.nonzero(v[:,1]<hip)[0].tolist())-set(np.nonzero(v[:,1]<ank+.4)[0].tolist())
        # head scarf from the body surface
        g=[BF[x] for x in BG['body']]; ti=np.array([[c[0] for c in a] for a in tri(g)]); vv=v.copy(); s=smooth(vv,ti,inv,16); N=nrm(s,ti,inv); hy=hd[1]
        dr=np.clip((nk+.7-v[:,1])/1.2,0,1); s=s+N*(.17+.28*np.exp(-((v[:,1]-nk-.5)/.5)**2)+.22*dr)[:,None]
        g=[c for c in g if all(v[x[0],1]>nk-2.2 and abs(v[x[0],0])<2.3 for x in c)]; add(s,BT,g,W0,7,0); dele|=set(np.nonzero((v[:,1]>nk-.3)&(v[:,2]<hd[2]-.12)&(np.abs(v[:,0])<1.2))[0].tolist())|set(np.nonzero(v[:,1]>jt(v,'eye.L')[1]+np.where(v[:,2]<hd[2]+.55,.55,.88))[0].tolist())
    if shoes: V,T,F,W,d=fit(SY+f'clothes/{shoes}/{shoes}.mhclo',v); dele|=set(d); add(V,T,F,W,3,*SHO[shoes])
    body=[BF[x] for x in BG['body'] if not all(c[0] in dele for c in BF[x])]; add(v,BT,body,W0,0,SKL[skin]); b=P[-1]
    mo=jt(v,'oris05')*.5+jt(v,'oris01')*.5; bp=v[b['src']]; r=bp-mo; jaw=np.clip((.42-r[:,1])/.35,0,1)*np.clip((bp[:,1]-(nk+.08))/.2,0,1)*np.clip((bp[:,2]-hd[2]+.05)/.3,0,1); lip=np.exp(-((r[:,0]/.27)**4+((r[:,1]+.0)/.13)**4)); chk=1-np.clip((r[:,1]-(-.1+np.abs(r[:,0])*.9))/.25,0,1)*(np.abs(r[:,0])>.28); b['b']=beard*np.clip(jaw*(1-lip)*chk,0,1); print('  beard',b['b'].max().round(2),(b['b']>.3).sum(),'mouth',mo.round(2),'neck',nk.round(2)); b['b'][W0[b['src']][:,[SI['head']]+[SI[x] for x in SB if bmap(x)=='Head']].sum(1)<.35]=0
    V,T,F,W,_=fit(MH+'src/low-poly.mhclo',v); add(V,T,F,W,6,EY,q4(0))
    e=['eyebrow009','eyebrow010'][brow]; V,T,F,W,_=fit(SY+f'eyebrows/{e}/{e}.mhclo',v); add(V,T,F,W,4,EY,q4(1+brow))
    if sex=='f': V,T,F,W,_=fit(SY+'eyelashes/eyelashes01/eyelashes01.mhclo',v); add(V,T,F,W,9,EY,q4(3))
    if hair: V,T,F,W,_=fit(SY+f'hair/{hair}/{hair}.mhclo',v); add(V,T,F,W,4,*HA[hair])
    wh=np.zeros((1,len(SB))); wh[0,SI['head']]=1
    allh=v[[c[0] for x in BG['body'] for c in BF[x]]]; tp=allh[:,1].max(); 
    # pose and merge
    for q in P:
        fl=q['p']; t=np.array([f(fl,q['w'])])[0]; q['p']=t*.1; _,iv=np.unique(q['src'],return_inverse=True); q['n']=nrm(q['p'],q['i'],iv.ravel()); w=np.zeros((len(t),23)); np.add.at(w.T,MAP,q['w'].T); q['w']=w
    sh=np.concatenate([q['p'][q['s']==3] for q in P if (q['s']==3).any()] or [P[0]['p']]); g0=sh[:,1].min(); H=(tp*.1-g0); k=size/H
    if hat:
        c=(0,tp*.1-.050,hd[2]*.1+.005+.0); r=lathe(c,[(.099,-.015),(.102,.02),(.108,.033),(.121,.041),(.122,.047),(.10,.058),(.05,.064),(.001,.065)][::-1],10,.86,1.08,tilt=.02); P.append(dict(p=r['p'],i=r['i'],n=nrm(r['p'],r['i'],weld(r['p'])),uv=r['uv'],w=r['w'],s=r['s'],l=np.zeros(len(r['p'])),b=np.zeros(len(r['p']))))
        S=14;V=[];ii=[]
        for y0 in(0,1):
            for x in range(S+1):
                a=(x/S-.5)*2.3; e=np.cos(a/2.3*np.pi); V.append([np.sin(a)*.080,c[1]-.012-y0*.004,c[2]+np.cos(a)*.097]); V.append([np.sin(a)*.09,c[1]-.012-y0*.004-.020*e,c[2]+np.cos(a)*.105+.055*e+.002])
            for x in range(S): z=y0*2*(S+1)+x*2; t=[[z,z+1,z+2],[z+2,z+1,z+3]]; ii+=t if y0==0 else [a[::-1] for a in t]
        V=np.array(V);ii=np.array(ii); w=np.zeros((len(V),23)); w[:,6]=1; P.append(dict(p=V,i=ii,n=nrm(V,ii,np.arange(len(V))),uv=np.zeros((len(V),2)),w=w,s=np.full(len(V),11.),l=np.zeros(len(V)),b=np.zeros(len(V))))
    Jp={n:(x*.1-[0,g0 if n!='root' else 0,0])*k for n,x in J.items()}; Jp['root']=np.zeros(3); SKe=[]
    for bi,n in enumerate(BN):
        pr=AR[n][2]; Rg=QM[n][:3,:3]
        if pr in BI: Rp=QM[pr][:3,:3]; t=Rp.T@(Jp[n]-Jp[pr]); r=Rp.T@Rg
        else: t=Jp[n]; r=Rg
        q=bodies['m']['R'][n][1]; SKe.append([*t.tolist(),*np.asarray(q,float).tolist()])
    o=0; I=[]
    for q in P: I.append(q['i']+o); o+=len(q['p'])
    c=lambda x:np.concatenate([q[x] for q in P]); p=(c('p')-[0,g0,0])*k; W=c('w'); j=np.argsort(-W,1)[:,:4]; ww=np.take_along_axis(W,j,1); ww/=ww.sum(1,keepdims=True); wb=np.round(ww*255).astype(int); wb[:,0]+=255-wb.sum(1); I=np.concatenate(I)
    fc=(hd*.1-[0,g0,0])*k; eye=jt(v,'eye.L')*.1; eye=(eye-[0,g0,0])*k; print(name,'v',o,'tri',len(I),'H',round(H,3),{n:np.round(Jp[n],2).tolist() for n in('thigh_l','calf_l','foot_l','upperarm_l','hand_l','Head')},'eye',eye.round(3))
    nlayer=CLO[clothes][1] if clothes else 0
    return dict(name=name,sex=sex,skeleton=SKe,nlayer=nlayer,dims=dict(eye=float(eye[1]),eyez=float(eye[2]),wrist=float(Jp['hand_l'][0]),neck=float(Jp['neck_01'][1]),hip=float(Jp['thigh_l'][1])),arr=dict(position=p.astype(np.float32),normal=np.concatenate([c('n'),c('b')[:,None]],1).astype(np.float32),uv=c('uv').astype(np.float32),slot=np.stack([c('s'),c('l')],1).astype(np.uint8),skinIndex=j.astype(np.uint8),skinWeight=wb.astype(np.uint8),index=I.astype(np.uint32)))
D_=dict
L=[look('hero','m','m',.12,.75,-.1,'male_casualsuit05','short04','shoes01',0,2,size=1.80,face=D_(african=.1,chin_prominent_incr=.3)),
 look('cop','m','mm',.25,.8,.1,'male_casualsuit01','short04','shoes03',0,2,hat='police',size=1.80,face=D_(head_square=.7,nose_hump_incr=.4)),
 look('suit','m','mm',.4,.5,.2,'male_elegantsuit01','short02','shoes03',0,2,size=1.77,face=D_(head_rectangular=.7,nose_scale_vert_incr=.5)),
 look('tee','m','m',.05,.6,-.3,'male_casualsuit04','short01','shoes05',0,2,size=1.75,face=D_(african=.3,head_oval=.8,mouth_lowerlip_volume_incr=.4)),
 look('long','m','m2',.1,.5,.15,'male_casualsuit02','short04','shoes06',0,2,size=1.78,face=D_(head_round=.7,nose_scale_horiz_incr=.6)),
 look('white','m','mm',.35,.6,.5,'male_casualsuit06','short01','shoes05',0,2,size=1.74,face=D_(head_fat_incr=.7,nose_hump_incr=.6,chin_width_incr=.6)),
 look('elder','m','mo',.95,.4,.25,'male_casualsuit03','short04','shoes01',0,2,size=1.70,face=D_(nose_point_down=.5,nose_scale_depth_incr=.5)),
 look('denim','m','m2',.2,.7,.0,'male_casualsuit01','short02','shoes01',0,2,size=1.77,face=D_(head_invertedtriangular=.8,nose_scale_vert_incr=.7,asian=.15)),
 look('jacket','m','mm',.5,.6,.25,'male_casualsuit05','short02','shoes03',0,2,size=1.76,face=D_(african=.2,head_square=.8,nose_scale_horiz_incr=.8,chin_height_incr=.4)),
 look('long2','m','mm',.65,.5,.45,'male_casualsuit02','short01','shoes01',0,2,size=1.73,face=D_(head_fat_incr=1,nose_point_down=.6,nose_hump_incr=.8)),
 look('tee2','m','m2',.0,.4,-.5,'male_casualsuit04','short04','shoes06',0,2,size=1.72,face=D_(asian=.25,head_oval=.6,nose_point_up=.5,chin_width_decr=.6)),
 look('f_tee','f','f',.05,.5,-.1,'female_casualsuit01','long01','shoes05',1,size=1.66,face=D_(head_oval=.7,nose_scale_horiz_decr=.4)),
 look('f_pony','f','fm',.25,.5,.15,'female_casualsuit01','ponytail01','shoes06',1,size=1.64,face=D_(african=.25,head_round=.7,mouth_scale_horiz_incr=.6)),
 look('f_shirt','f','fm',.3,.5,.0,'female_elegantsuit01','braid01','shoes03',1,size=1.65,face=D_(head_invertedtriangular=.7,nose_hump_incr=.3)),
 look('f_bob','f','f2',.15,.5,.3,'female_casualsuit01','bob02','shoes06',1,size=1.62,face=D_(head_round=1,nose_scale_horiz_incr=.5,mouth_lowerlip_volume_incr=.6)),
 look('f_lady','f','fm',.55,.4,.35,'female_elegantsuit01','ponytail01','shoes03',1,size=1.61,face=D_(head_square=.6,nose_scale_vert_incr=.5)),
 look('hijab','f','f',.15,.5,.1,'female_casualsuit01',None,'shoes05',1,veil='tunic',size=1.64,face=D_(african=.15,head_oval=.6,mouth_scale_horiz_incr=.4)),
 look('abaya','f','fm',.45,.5,.3,None,None,'shoes03',1,veil='abaya',size=1.63,face=D_(head_round=.8,nose_scale_vert_incr=.5))]
exec(open('BUILD/work/old_clips.py').read())
blob=bytearray()
def put(a):
    while len(blob)%4: blob.append(0)
    o=len(blob); blob.extend(a.tobytes()); return [o,int(a.size),{'float32':'f','uint8':'b','uint16':'h','uint32':'i'}[a.dtype.name]]
J=dict(bones=BN,parents=[BI.get(AR[n][2],-1) for n in BN],pelvisRest=AR['pelvis'][0].tolist(),legRest=float(globals_({n:AR[n] for n in BN})['thigh_l'][1,3]),layers=len(LAY),nlayers=len(NLAY),looks=[{**{k:v for k,v in l.items() if k!='arr'},'arr':{k:put(v) for k,v in l['arr'].items()}} for l in L],clips={k:{**{a:b for a,b in c.items() if a not in'qt'},'q':put(c['q']),'t':put(c['t'])} for k,c in CL.items()})
R='BUILD/work/raw'; os.makedirs(R,exist_ok=True); open(R+'/people.bin','wb').write(blob); json.dump(J,open(R+'/people.json','w'),default=float)
def strip(ls,s,f):
    n=4; rows=(len(ls)+n-1)//n; A=Image.new(ls[0].mode,(s*n,s*rows)); [A.paste(im.resize((s,s)) if im.size[0]!=s else im,((i%n)*s,(i//n)*s)) for i,im in enumerate(ls)]; A.save(OUT+'/'+f,quality=84,method=4); return A
A=strip(LAY,SZ,'people_c.webp'); strip(NLAY,512,'people_n.webp'); A.convert('RGB').resize((1000,250*((len(LAY)+3)//4))).save('BUILD/work/atlas.jpg'); print('layers',len(LAY),len(NLAY),len(blob))
