exec(open(HERE+'/common.py').read()); BG='b9b4ac'; Z=6.86
JO,CI,BA=HERE+'/fonts/Jost.ttf',HERE+'/fonts/Cinzel.ttf',HERE+'/fonts/Barlow-Medium.ttf'
O=barrel(18.75,13.1,20.1,30,2.0,.25); W=barrel(14.9,11.3,15.2,30,2.0,.2)
def at(a,R): return float(np.interp(math.radians(a)%(2*math.pi),np.append(TH,2*math.pi),np.append(R,R[0])))
def grain(m,sc_,st,d,obj='Position'):
    s=N(m); g=s.n('NewGeometry'); mp=s.n('Mapping'); mp.inputs['Scale'].default_value=sc_; s.l(g.outputs['Position'],mp.inputs[0]); no=s.n('TexNoise'); no.inputs['Scale'].default_value=1; no.inputs['Detail'].default_value=3; s.l(mp.outputs[0],no.inputs[0]); s.bump(no.outputs[0],st,d); return m
nylon=grain(mat('nylon','5f5d59',.62,ior=1.5),(14,14,14),.25,.03)
brushed=grain(mat('brushed','827e78',.42,1),(22,.25,22),.4,.035); pol_=mat('pol','bdbab4',.16,1); dark=mat('dark','1a1a1a',.6)
# case: matte body with crisp edges, a thin shadow line, then the bezel plate
rings('body',[(O-.6,6.35),(O-.12,6.3),(O,6.1),(O-.05,3.4),(O-1.5,1.0),(O-2.4,.3),(O-4,0)],nylon,25,cap1=True); rings('gap',[(O-.55,6.2),(O-.55,7.2)],dark,30)
rings('bzside',[(O-.5,6.62),(O-.22,6.66),(O-.2,7.55)],brushed,20); rings('bzpol',[(O-.2,7.55),(O-1.0,9.12),(O-1.12,9.2)],pol_,12)
zt=lambda u:9.2+(9.8-9.2)*u # the top slopes up toward the glass
rings('bztop',[(O-1.12,9.2),(W+.3,9.8)],brushed,12); rings('bzin',[(W+.3,9.8),(W+.02,9.5),(W,9.0)],pol_,12)
rings('glass',[(W-.02,9.35),(W-.15,9.5),(W*.5,9.5)],glass,30,cap1=True)
def ztop(x,y):
    a=math.degrees(math.atan2(x,y)); r=math.hypot(x,y); return zt(max(0,min(1,(at(a,O-1.12)-r)/(at(a,O-1.12)-at(a,W+.3)))))
SCR=[(sx*13.35,sy*13.6) for sx in (1,-1) for sy in (1,-1)]
eng=mat('eng','161616',.5)
for m in range(60): # fine scale cut into the bezel
    a=m*6; big=m%5==0; r0=at(a,W)+.55; r1=r0+(.95 if big else .6); d=pol(a+90,.1 if big else .055); p,q=pol(a,r0),pol(a,r1)
    if min(math.hypot(q[0]-x,q[1]-y) for x,y in SCR)<1.45: continue
    mesh('e',[(p[0]-d[0],p[1]-d[1],ztop(*p)+.012),(q[0]-d[0],q[1]-d[1],ztop(*q)+.012),(q[0]+d[0],q[1]+d[1],ztop(*q)+.012),(p[0]+d[0],p[1]+d[1],ztop(*p)+.012)],[(0,3,2,1)],eng,None)
for x,y in SCR:
    z=ztop(x,y); bpy.ops.mesh.primitive_cylinder_add(radius=1.12,depth=.02,location=(x,y,z+.02),vertices=64); bpy.context.object.data.materials.append(dark)
    bpy.ops.mesh.primitive_cylinder_add(radius=.98,depth=.24,location=(x,y,z+.03),vertices=64); c=bpy.context.object; c.data.materials.append(pol_); b=c.modifiers.new('b','BEVEL'); b.width=.09; b.segments=2; bpy.ops.object.shade_smooth_by_angle(angle=.6)
    poly([(x-.72,y-.1),(x+.72,y-.1),(x+.72,y+.1),(x-.72,y+.1)],z+.145,.015,dark)
for sx in (1,-1): # lugs: part of the case, angled down
    for sy in (1,-1):
        pr=[(17.5,6.15),(20.3,6.15),(22.4,5.2),(22.9,4.2),(22.9,1.6),(22.2,.9),(17.5,.9)]; n=len(pr); v=[(sx*x,sy*y,z) for x in (9.15,12.75) for y,z in pr]
        ob=mesh('lug',v,[tuple(range(n)),tuple(n+i for i in range(n))[::-1]]+[(i,n+i,n+(i+1)%n,(i+1)%n) for i in range(n)],nylon,30)
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); b=ob.modifiers.new('b','BEVEL'); b.width=.22; b.segments=2
st=grain(mat('st',os.environ.get('BAND','5d6146'),.58,ior=1.45),(9,9,9),.15,.03)
for g in (1,-1): strap(g,18.9,3.9,18.0,16.5,2.5,st,None,pad=.35,drop=13)
crown(18.5,2.45,2.5,pol_,brushed,teeth=34)
for sy in (1,-1): # flat buttons that follow the side of the case
    k=min(range(NA),key=lambda i:abs(CY[i]*O[i]-9.6)+(SX[i]<0)*99); x0,y0=O[k]*SX[k],O[k]*CY[k]; e=math.atan2(O[k-6]*CY[k-6]-O[k+6]*CY[k+6],O[k-6]*SX[k-6]-O[k+6]*SX[k+6])-math.pi/2
    for ll,hh,d0,d1,mm,b in ((5.3,2.9,-2,.12,dark,.1),(4.7,2.2,-2,1.0,brushed,.28)):
        bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,0)); c=bpy.context.object; c.scale=(d1-d0,ll,hh); bpy.ops.object.transform_apply(scale=True); d=(d0+d1)/2
        c.location=(x0+d*math.cos(e),sy*(y0+d*math.sin(e)),4.6); c.rotation_euler.z=sy*e; c.data.materials.append(mm); q=c.modifiers.new('b','BEVEL'); q.width=b; q.segments=3; bpy.ops.object.shade_smooth_by_angle(angle=.7)
# ---------------- three dials
L=dict(A=dict(dial='efe4cb',ring='f5ecd8',ink='17181a',hand='131417'),B=dict(dial='26282a',ring='1b1c1e',ink='e9e5da',hand='d9d9d6'),C=dict(dial='c9c9c6',ring='dadad7',ink='1a1b1e',hand='1c2f6e'))[D]
dialm=grain(mat('dial',L['dial'],.62 if D!='C' else .45,metal=0 if D!='C' else .25),(26,26,26) if D!='C' else (.5,30,30),.12,.012); ringm=mat('ring',L['ring'],.55); ink=mat('ink',L['ink'],.45)
FI=W-.85; TI=W-2.35 # the raised minute track runs from TI to FI
rings('flange',[(W-.01,9.1),(FI,7.2),(FI,7.0)],mat('fl',L['ring'],.45),15)
rings('ring',[(FI+.05,7.1),(TI+.12,7.1),(TI,7.0),(TI,6.8)],ringm,15); rings('dial',[(TI+.3,Z),(TI*.5,Z)],dialm,15,cap1=True)
for m in range(60):
    a=m*6; big=m%5==0; r1=at(a,FI)-.2; r0=at(a,TI)+(.3 if big else .62); bar(a,r0,r1,.24 if big else .07,.24 if big else .07,7.1,.012,ink)
def line(R,w):
    pts=lambda k:[((R[i]+k)*SX[i],(R[i]+k)*CY[i]) for i in range(0,NA,2)]; poly([pts(w/2),pts(-w/2)],7.1,.012,ink)
if D!='B': # a sunken middle with its own fine texture, above the screen
    CI_=barrel(7.1,5.5,6.7,24,2.0,.1); cm=mat('cm','e6d9bd' if D=='A' else 'bfc0bf',.6 if D=='A' else .42,0 if D=='A' else .3); s=N(cm); g=s.n('NewGeometry'); x=s.n('SeparateXYZ'); s.l(g.outputs['Position'],x.inputs[0])
    if D=='A': rr=s.math('SQRT',s.math('ADD',s.math('MULTIPLY',x.outputs[0],x.outputs[0]),s.math('MULTIPLY',x.outputs[1],x.outputs[1])))
    s.bump(s.math('PINGPONG',rr if D=='A' else x.outputs[1],.14),.5,.12)
    rings('cen',[(CI_*1.0,Z+.02),(CI_*.5,Z+.02)],cm,15,cap1=True); rings('step',[(CI_+.17,Z),(CI_+.1,Z+.09),(CI_,Z+.09),(CI_-.03,Z+.02)],ringm if D=='A' else pol_,15)
def hnd(L_,shape,a,z,m,ridge=.2,strip=None): # shape: (width, distance) pairs, right side
    n=len(shape); r=[(w,y) for w,y in shape]+[(-w,y) for w,y in shape[::-1]]; n=len(r)
    v=[(x,y,0) for x,y in r]+[(x,y,.08) for x,y in r]+[(x*.05,y,ridge) for x,y in r]
    f=[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for k in (0,1) for i in range(n)]
    ob=mesh('hand',v,f,m,15); ob.location.z=z; ob.rotation_euler.z=-math.radians(a)
    if strip: q=poly(strip,z+.17,.05,lume); q.rotation_euler.z=-math.radians(a)
P=lambda w,ht,dy=0,dx=0:(w,ht,dy,dx)
if D=='A':
    line(FI-.2,.05); line(TI+.62,.05)
    hm=mat('hm',L['hand'],.18,coat=.6)
    for h,(x,y) in {12:(0,10.75),1:(5.75,10.55),2:(9.75,6.0),3:(10.95,0),4:(10.0,-6.0),5:(7.3,-10.6)}.items():
        for hh,xx in {(h,x),(12-h if h not in(12,) else 12,-x)}: glyph(str(hh),JO,(xx,y,None,3.0),0,Z,.014,ink,0,bev=0,space=.96)
    hnd(0,[(.22,-2.4),(.34,0),(.52,4.6),(.05,8.3)],304.5,7.45,hm); hnd(0,[(.2,-2.8),(.3,0),(.42,7.2),(.04,12.0)],54,7.9,hm); cap(.72,7.2,8.3,hm)
elif D=='B':
    for h in range(1,13):
        if h==6: continue
        a=h*30; r1=at(a,TI)-.45; r0=r1-(4.3 if h not in(5,7) else 2.5)
        for o in ((-.55,.55) if h==12 else (0,)):
            dx,dy=pol(a+90,o); 
            for (g,z,hh,mm,w,b) in ((0,Z,.42,pol_,.8,.1),(.2,Z+.37,.09,lume,.42,.015)):
                p,q=pol(a,r0+g),pol(a,r1-g); e=pol(a+90,w/2); poly([(p[0]+dx-e[0],p[1]+dy-e[1]),(q[0]+dx-e[0],q[1]+dy-e[1]),(q[0]+dx+e[0],q[1]+dy+e[1]),(p[0]+dx+e[0],p[1]+dy+e[1])],z,hh,mm,b)
    hm=pol_; hnd(0,[(.42,-2.3),(.42,8.0),(.3,8.2)],304.5,7.45,hm,strip=[(-.2,2.4),(-.2,7.6),(.2,7.6),(.2,2.4)]); hnd(0,[(.36,-2.8),(.36,11.8),(.25,12.0)],54,7.9,hm,strip=[(-.17,3),(-.17,11.4),(.17,11.4),(.17,3)]); cap(.75,7.2,8.35,hm)
else:
    line(FI-.2,.05); line(TI+.62,.05)
    for h,(s_,x,y,w,ht) in {12:('XII',0,10.35,4.1,4.0),1:('I',5.45,10.15,.75,4.2),2:('II',9.35,5.6,1.75,4.2),3:('III',10.0,0,2.7,4.0),4:('IIII',9.35,-5.6,3.3,4.2),5:('V',7.35,-10.4,2.1,3.1),7:('VII',-7.35,-10.4,2.9,3.1),8:('VIII',-9.35,-5.6,4.1,4.2),9:('IX',-10.0,0,2.7,4.0),10:('X',-9.35,5.6,2.4,4.2),11:('XI',-5.45,10.15,2.6,4.2)}.items():
        a=h*30 if h!=12 else 0; a={1:27,2:58,4:122,5:146,7:214,8:238,10:302,11:333}.get(h,a); glyph(s_,CI,(x,y,w,ht),-a,Z,.014,ink,.22,bev=0)
    hm=mat('hm',L['hand'],.16,.85,coat=.5); hnd(0,[(.2,-2.2),(.3,1.2),(.62,5.6),(.03,8.4)],304.5,7.45,hm,.26); hnd(0,[(.18,-2.6),(.26,1.2),(.48,8.2),(.03,12.0)],54,7.9,hm,.26); cap(.72,7.2,8.3,hm)
glyph('CONDOR',BA,(0,3.9 if D!='B' else 5.0,None,.74),0,Z+(.03 if D!='B' else 0),.014,ink,0,bev=0,space=1.55)
