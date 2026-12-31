# Watch body as solids, in mm. x right, y to 12, z up from the back.
import cadquery as cq, math, json
W,H,END=20.2,23.8,11.9      # half width, half height, half width of the flat ends
TOP=8.65; ZS,ZP=5.35,4.7   # heights from the project 3D files
# --- plan outline: flat ends, bulging sides
plan=(cq.Workplane('XY').moveTo(-END,H).lineTo(END,H).threePointArc((W,0),(END,-H)).lineTo(-END,-H).threePointArc((-W,0),(-END,H)).close().extrude(12))
plan=plan.edges('|Z').fillet(1.3)
# --- side profile (YZ): flat in the middle, falling to the ends, with a curved belly for the wrist
prof=(cq.Workplane('YZ').moveTo(-17,0).lineTo(17,0).threePointArc((21,0.75),(H+1,2.3)).lineTo(H+1,5.6).threePointArc((21.2,7.7),(16.6,TOP)).lineTo(-16.6,TOP)
      .threePointArc((-21.2,7.7),(-H-1,5.6)).lineTo(-H-1,2.3).threePointArc((-21,0.75),(-17,0)).close().extrude(50,both=True))
body=plan.intersect(prof)
# polished chamfer along the whole top edge: every edge between a top face and a side face
def sides(f):
    n=f.normalAt(); return abs(n.z)<.05
def istop(f):
    n=f.normalAt(); return n.z>.3
side=[e for f in body.faces().vals() if sides(f) for e in f.Edges()]; topE=[e for f in body.faces().vals() if istop(f) for e in f.Edges()]
es=[e for e in topE if any(e.isSame(s) for s in side)]
print('edges',len(es),[(round(e.Center().x,1),round(e.Center().y,1),round(e.Center().z,1)) for e in es])
done=False
for fn in ('chamfer','fillet'):
    for c in (.9,.7,.5,.35):
        try:
            b2=body.newObject(es); b2=getattr(b2,fn)(c); assert b2.val().isValid(); body=b2; print(fn,c); done=True; break
        except Exception as x: print('no',fn,c,x)
    if done: break
# strap slots, and the opening for dial and crystal
for s in (1,-1):
    body=body.cut(cq.Workplane('XY').box(20.3,8,20).translate((0,s*(20.4+4),5)))
body=body.cut(cq.Workplane('XY',origin=(0,0,4)).circle(16.95).extrude(10))
ring=(cq.Workplane('XZ').moveTo(16.95,6.2).lineTo(16.95,TOP).lineTo(17.5,TOP).lineTo(17.5,9.55).lineTo(17.2,9.85).lineTo(16.3,9.85).lineTo(16.05,9.6).lineTo(16.05,8.55).lineTo(15.45,6.9).lineTo(15.45,6.2).close().revolve(360,(0,0,0),(0,1,0)))
crystal=cq.Workplane('XY',origin=(0,0,8.6)).circle(16.03).extrude(.95).faces('>Z').edges().chamfer(.18)
# crown, on the Miyota stem height, and two pushers 31 degrees up and down
def crownat():
    c=cq.Workplane('YZ',origin=(19.6,0,ZS)).circle(1.5).extrude(1.0)
    g=cq.Workplane('YZ',origin=(20.35,0,ZS)).circle(2.75).extrude(2.7).edges().chamfer(.35)
    for i in range(36):
        a=i*10; g=g.cut(cq.Workplane('YZ',origin=(20.6,0,ZS)).rect(.24,.5).extrude(2.05).translate((0,0,2.75)).rotate((0,0,ZS),(1,0,ZS),a))
    return c.union(g)
crown=crownat()
def pusher(a):
    p=cq.Workplane('YZ',origin=(17.9,0,ZP)).slot2D(4.4,2.2).extrude(5.1).faces('>X').edges().chamfer(.3)
    p=p.union(cq.Workplane('YZ',origin=(16.9,0,ZP)).slot2D(5.4,3.1).extrude(4.35).faces('>X').edges().chamfer(.2))
    return p.rotate((0,0,0),(0,0,1),a)
push=pusher(31).union(pusher(-31))
# strap: one flat band that drops around the wrist
def strap(t=2.7,w=20.0):
    R=27.0; y0,z0=20.4,5.75; a0=math.radians(14); pts=[(y0,z0)]
    n=34; L=46/n; y,z,a=y0,z0,a0
    for i in range(n):
        a+=L/R*(1.25 if i<16 else .8); y+=L*math.cos(a); z-=L*math.sin(a); pts.append((y,z))
    path=cq.Workplane('YZ').spline(pts,tangents=[(math.cos(a0),-math.sin(a0)),(math.cos(a),-math.sin(a))])
    pl=cq.Plane(origin=(0,y0,z0),xDir=(1,0,0),normal=(0,math.cos(a0),-math.sin(a0)))
    s=cq.Workplane(pl).rect(w,t).sweep(path)
    try: s=s.edges('not(|X)').fillet(.55)
    except Exception as x: print('strap fillet',x)
    return s
st=strap(); straps=st.union(st.mirror('XZ'))
def save(n,w,tol=.012,ang=.06): cq.exporters.export(w,n+'.stl',tolerance=tol,angularTolerance=ang); b=w.val().BoundingBox(); print(n,[round(v,1) for v in (b.xlen,b.ylen,b.zlen)],w.val().isValid())
# case split in satin and polished faces
from cadquery import Compound,Shape
sat,pol=[],[]
for f in body.faces().vals():
    p=sum(e.Length() for e in f.Edges()); n=f.normalAt(); c=f.Center()
    (pol if f.Area()/p<.42 and c.z>4.5 and .15<n.z<.95 else sat).append(f)
print(len(sat),len(pol))
for n,l in(('case_satin',sat),('case_polish',pol)):
    if l: cq.exporters.export(cq.Workplane(obj=Compound.makeCompound(l)),n+'.stl',tolerance=.01,angularTolerance=.04)
for n,w in dict(ring=ring,crystal=crystal,crown=crown,push=push,straps=straps).items(): save(n,w)
save('body',body)
# ---- checks against the real parts
V=lambda w:sum(s.Volume() for s in w.vals()) if w.vals() else 0
inside=cq.Workplane('XY',origin=(0,0,1)).circle(16.5).extrude(5.45)      # movement, battery, ring board and holder live in here
hollow=body.cut(inside)
print('room for the insides: material left outside it', round(V(hollow)), 'mm3; any of the insides poking out:', round(V(inside.cut(body.union(cq.Workplane('XY',origin=(0,0,4)).circle(16.95).extrude(4.65)))),2),'mm3')
b=body.val().BoundingBox(); print('size',round(b.xlen,1),'x',round(b.ylen,1),'thick',9.85)
edge=lambda a:max(r/100 for r in range(1700,2300) if body.val().isInside(cq.Vector(r/100*math.cos(math.radians(a)),r/100*math.sin(math.radians(a)),4.7)))
print('case edge at the pushers',edge(31),edge(-31),'pusher tip at 23.0, collar at 21.25; case edge at the crown',edge(0),'crown from 20.35 to 23.05')
print('strap to case overlap',round(V(st.intersect(body)),2),'mm3')
