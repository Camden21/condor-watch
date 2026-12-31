# Case measured from a photo, 41 mm wide, in mm. x right, y to 12, z up from the back.
import cadquery as cq, math
from cadquery import Compound
K=20.5/335                    # photo units to mm
ZS,ZP=5.35,4.7                # crown and pusher heights, from the project 3D files
PLATE,TOP=8.35,9.85
quarter=[(224,338),(236,305),(261,262),(283,226),(305,180),(322,120),(332,55),(335,0)]
def outline(shrink=0,at=0):
    q=[(x*K-shrink,y*K-(shrink if i==0 else 0)) for i,(x,y) in enumerate(quarter)]
    right=q+[(x,-y) for x,y in q[-2::-1]]
    w=cq.Workplane('XY',origin=(0,0,at)).moveTo(-q[0][0],q[0][1]).lineTo(*q[0]).spline(right[1:],includeCurrent=True)
    return w.lineTo(-q[0][0],-q[0][1]).spline([(-x,y) for x,y in right[-2::-1]],includeCurrent=True).close()
def window(grow=0,at=0):      # the barrel-shaped opening
    p=[(170*K+grow,263*K+grow),(208*K+grow,205*K),(243*K+grow,115*K),(261*K+grow,0)]
    right=p+[(x,-y) for x,y in p[-2::-1]]
    return cq.Workplane('XY',origin=(0,0,at)).moveTo(-p[0][0],p[0][1]).lineTo(*p[0]).spline(right[1:],includeCurrent=True).lineTo(-p[0][0],-p[0][1]).spline([(-x,y) for x,y in right[-2::-1]],includeCurrent=True).close()
DIAL_R=225*K; print('visible dial radius',round(DIAL_R,2))
plate=outline(0,PLATE).extrude(TOP-PLATE)
def rim(w,z,fn,sizes):
    for c in sizes:
        try:
            b=getattr(w.faces(z).edges(),fn)(c)
            if b.val().isValid(): print(fn,z,c); return b
        except Exception as x: pass
    print('no edge on',z); return w
plate=rim(plate,'>Z','chamfer',(.3,.25,.2,.12)); plate=rim(plate,'<Z','chamfer',(.2,.12))
plate=plate.cut(window(0,PLATE-1).extrude(5)).cut(window(.55,TOP-.32).extrude(1))   # opening, and the step the crystal sits in
SC=[(sx*232*K,sy*236*K) for sx in(1,-1) for sy in(1,-1)]
for x,y in SC: plate=plate.cut(cq.Workplane('XY',origin=(x,y,TOP-.75)).circle(1.22).extrude(2))
screws=None
for i,(x,y) in enumerate(SC):
    s=cq.Workplane('XY',origin=(0,0,TOP-.9)).circle(1.13).extrude(.84).faces('>Z').edges().fillet(.22)
    for a in (0,90): s=s.cut(cq.Workplane('XY',origin=(0,0,TOP-.42)).rect(1.35,.3).extrude(1).rotate((0,0,0),(0,0,1),a+20+i*37))
    s=s.translate((x,y,0)); screws=s if screws is None else screws.union(s)
band=outline(.45,.0).extrude(PLATE-.0)
band=rim(band,'<Z','chamfer',(1.6,1.2,.8,.5))
band=band.cut(cq.Workplane('XY',origin=(0,0,1)).circle(16.5).extrude(5.45)).cut(window(-.0,6.45).extrude(5))
lug=None
for sx in(1,-1):
    for sy in(1,-1):
        l=(cq.Workplane('YZ',origin=(10.15,0,0)).moveTo(17.8,1.2).lineTo(17.8,7.2).lineTo(23.7,6.7).threePointArc((24.75,6.1),(25.1,5.0)).lineTo(25.1,1.7).lineTo(23.6,.7).lineTo(19,.7).close().extrude(3.55))
        l=l.edges('|X').edges('>Y').fillet(.3); l=l.faces('>X').edges().chamfer(.18)
        if sx<0: l=l.mirror('YZ')
        if sy<0: l=l.mirror('XZ')
        band=band.union(l)
inside=cq.Workplane('XY',origin=(0,0,1)).circle(16.5).extrude(5.45); band=band.cut(inside)
# the four panels between the round dial and the barrel window: top and bottom slope in, the sides are flat
panels=None
def sector(p):
    return cq.Workplane('XY',origin=(0,0,6.0)).polyline(p).close().extrude(6)
far=60; cx,cy=170*K,263*K; ang=math.atan2(190,122); g=.06
corner=(far*math.cos(math.atan2(cy,cx)),far*math.sin(math.atan2(cy,cx)))
base=window(-.02,6.9).extrude(4).cut(cq.Workplane('XY',origin=(0,0,6)).circle(DIAL_R).extrude(5))
c=corner; top=sector([(0,0),(-c[0]+g*2,c[1]),(c[0]-g*2,c[1])]); side=sector([(0,0),(c[0],c[1]-g*2),(c[0],-c[1]+g*2)])
def under(y0,z0,y1,z1): # everything below a sloped plane
    m=(z1-z0)/(y1-y0); f=lambda y:z0+m*(y-y0)
    return cq.Workplane('YZ').moveTo(0,5).lineTo(30,5).lineTo(30,f(30)).lineTo(0,f(0)).close().extrude(40,both=True)
t1=base.intersect(top).intersect(under(DIAL_R*.95,7.75,263*K,8.3)); s1=base.intersect(side).intersect(cq.Workplane('XY',origin=(0,0,5)).rect(80,80).extrude(3.25))
pan=[t1,t1.mirror('XZ'),s1,s1.mirror('YZ')]
tiny=None
for sx in(1,-1):
    for sy in(1,-1):
        s=cq.Workplane('XY',origin=(0,0,8.15)).circle(.42).extrude(.16).cut(cq.Workplane('XY',origin=(0,0,8.22)).rect(1,.14).extrude(1).rotate((0,0,0),(0,0,1),35*sx+20*sy)).translate((sx*181*K,sy*178*K,0)); tiny=s if tiny is None else tiny.union(s)
crystal=window(.5,8.55).extrude(1.0); crystal=rim(crystal,'>Z','chamfer',(.12,.08))
body=plate.union(band)
# crown, on the Miyota stem height, and two pushers 31 degrees up and down
def crownat():
    c=cq.Workplane('YZ',origin=(19.8,0,ZS)).circle(1.5).extrude(1.0)
    g=cq.Workplane('YZ',origin=(20.75,0,ZS)).circle(2.75).extrude(2.7).edges().chamfer(.35)
    for i in range(36):
        a=i*10; g=g.cut(cq.Workplane('YZ',origin=(21.0,0,ZS)).rect(.24,.5).extrude(2.05).translate((0,0,2.75)).rotate((0,0,ZS),(1,0,ZS),a))
    return c.union(g)
crown=crownat()
def pusher(a):
    p=cq.Workplane('YZ',origin=(17.5,0,ZP)).slot2D(4.4,2.2).extrude(5.1).faces('>X').edges().chamfer(.3)
    p=p.union(cq.Workplane('YZ',origin=(16.7,0,ZP)).slot2D(5.4,3.1).extrude(4.35).faces('>X').edges().chamfer(.2))
    return p.rotate((0,0,0),(0,0,1),a)
push=pusher(31).union(pusher(-31))
# strap: one flat band that drops around the wrist
def strap(t=2.6,w=20.0):
    R=27.0; y0,z0=21.1,4.9; a0=math.radians(12); pts=[(y0,z0)]
    n=34; L=46/n; y,z,a=y0,z0,a0
    for i in range(n):
        a+=L/R*(1.25 if i<16 else .8); y+=L*math.cos(a); z-=L*math.sin(a); pts.append((y,z))
    path=cq.Workplane('YZ').spline(pts,tangents=[(math.cos(a0),-math.sin(a0)),(math.cos(a),-math.sin(a))])
    pl=cq.Plane(origin=(0,y0,z0),xDir=(1,0,0),normal=(0,math.cos(a0),-math.sin(a0)))
    s=cq.Workplane(pl).rect(w,t).sweep(path)
    try: pass   # the edges are rounded in scene.py
    except Exception as x: print('strap fillet',x)
    return s
st=strap(); straps=st.union(st.mirror('XZ'))

def save(n,w,tol=.01,ang=.05):
    cq.exporters.export(w,n+'.stl',tolerance=tol,angularTolerance=ang)
import sys
for n,w in dict(j_plate=plate,j_band=band,j_screws=screws,j_tiny=tiny,j_crystal=crystal,j_crown=crown,j_push=push,j_straps=straps).items(): save(n,w)
save('j_panels',cq.Workplane(obj=Compound.makeCompound([p.val() for p in pan])))
V=lambda w:sum(s.Volume() for s in w.vals()) if w.vals() else 0
b=body.val().BoundingBox(); print('size',round(b.xlen,1),'x',round(b.ylen,1),'x',round(b.zlen,2),'valid',plate.val().isValid(),band.val().isValid())
print('insides touching the case:',round(V(inside.intersect(body)),3),'mm3')
edge=lambda a,z:max(r/100 for r in range(1650,2300) if band.val().isInside(cq.Vector(r/100*math.cos(math.radians(a)),r/100*math.sin(math.radians(a)),z)))
print('edge at pushers',edge(31,ZP),'at crown',edge(0,ZS),'thinnest wall at 3',round(edge(0,ZS)-16.5,2),'at 12',round(338*K-.45-16.5,2))
print('strap in case',round(V(st.intersect(body)),2),'mm3; smallest screw to insides',round(math.hypot(*SC[0])-1.22-16.5,2))
print('panels to crystal',round(8.55-max(p.val().BoundingBox().zmax for p in pan),2),'mm; hands reach 12.3, panels start at',round(DIAL_R,2))
print('crystal',round(2*(261*K+.5),1),'x',round(2*(263*K+.5),1))
