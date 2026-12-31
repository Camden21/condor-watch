import bpy,math,sys,os
from mathutils import Vector
D,CAM,OUT,SPP,RES=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]),int(sys.argv[5])
HERE=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def hexc(h):
    f=lambda c:c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
    return tuple(f(int(h[i:i+2],16)/255) for i in(0,2,4))+(1,)
def mat(name,color,rough=.4,metal=0,ior=1.5,coat=0,coatr=.05,bump=None,sheen=0,trans=0,layers=None):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=hexc(color); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    b.inputs['IOR'].default_value=ior; b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=coatr
    b.inputs['Sheen Weight'].default_value=sheen; b.inputs['Transmission Weight'].default_value=trans
    if bump or layers:
        co=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); nt.links.new(co.outputs['Object'],mp.inputs['Vector'])
        no=nt.nodes.new('ShaderNodeTexNoise'); nt.links.new(mp.outputs['Vector'],no.inputs['Vector'])
    if bump:
        scale,strength,dist=bump; mp.inputs['Scale'].default_value=scale; no.inputs['Scale'].default_value=1; no.inputs['Detail'].default_value=3
        bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=strength; bp.inputs['Distance'].default_value=dist
        nt.links.new(no.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs['Normal'],b.inputs['Normal'])
    if layers: # stacked sheets of two colors, seen as contour lines where the case curves
        w=nt.nodes.new('ShaderNodeTexWave'); w.bands_direction='Z'; w.inputs['Scale'].default_value=.6; w.inputs['Distortion'].default_value=2.2; w.inputs['Detail'].default_value=2; w.inputs['Detail Scale'].default_value=.12
        tl=nt.nodes.new('ShaderNodeMapping'); tl.inputs['Rotation'].default_value=(.30,.10,0); nt.links.new(co.outputs['Object'],tl.inputs['Vector']); nt.links.new(tl.outputs[0],w.inputs['Vector']); r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.35; r.color_ramp.elements[1].position=.75
        r.color_ramp.elements[0].color=hexc(layers[0]); r.color_ramp.elements[1].color=hexc(layers[1]); nt.links.new(w.outputs['Color'],r.inputs[0]); nt.links.new(r.outputs[0],b.inputs['Base Color'])
    return m
DS={
 'A':dict(case='74726e',pol='8b8984',strap='69724f',dial='efe8d6',ink='17191c',hand='14171c',font='/usr/share/fonts/truetype/crosextra/Caladea-Regular.ttf',ring='a19f9a'),
 'B':dict(case='1d4fa8',pol='2a62c4',strap='1b4796',dial='143a86',ink='f3f1ea',hand='f0efe9',font='/usr/share/fonts/opentype/inter/InterDisplay-ExtraBold.otf',ring='2a62c4',layers=('1c4ea4','2757ad')),
 'C':dict(case='4f5053',pol='6e6f73',strap='1a1b1d',dial='0c0d0f',ink='f2f0ea',hand='eceae4',font='/usr/share/fonts/opentype/inter/InterDisplay-Medium.otf',ring='8a8b8f'),
}.get(D) or dict(case='959088',pol='959088',strap='6d7050',dial='f0ead9',ink='17191c',hand='14171c',font='/usr/share/fonts/truetype/crosextra/Caladea-Regular.ttf',ring='85817a')
J=D=='J'
satin=mat('satin',DS['case'],.46,ior=1.8,bump=((9,1.2,9),.12,.03),layers=DS.get('layers'))
if D=='B': satin.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.3
polish=mat('polish',DS['pol'],.24,ior=2.15)
ringm=mat('ringm',DS['ring'],.07,ior=2.15,metal=0 if D=='B' else .55)
steel=mat('steel','c4c5c7',.18,metal=1)
rubber=mat('rubber',DS['strap'],.62,ior=1.45,bump=((14,14,14),.10,.02),sheen=.15)
dialm=mat('dial',DS['dial'],.32 if D in 'AJ' else .22,coat=.5 if D in 'AJ' else .8,coatr=.06)
ink=mat('ink',DS['ink'],.45); 
handm=mat('hand',DS['hand'],.16,metal=0 if D in 'AJ' else 1,ior=1.6) if D!='B' else mat('hand','d9dcdf',.15,metal=1)
rim=mat('rim','d9dbde',.14,metal=1); lume=mat('lume','eef0e4',.55)
glass=bpy.data.materials.new('glass'); glass.use_nodes=True; nt=glass.node_tree; nt.nodes.clear() # clear sapphire with an anti-glare coat
o=nt.nodes.new('ShaderNodeOutputMaterial'); mx=nt.nodes.new('ShaderNodeMixShader'); tr=nt.nodes.new('ShaderNodeBsdfTransparent'); gl=nt.nodes.new('ShaderNodeBsdfGlossy'); fr=nt.nodes.new('ShaderNodeFresnel'); mu=nt.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=.42
gl.inputs['Roughness'].default_value=.01; fr.inputs[0].default_value=1.45
nt.links.new(fr.outputs[0],mu.inputs[0]); nt.links.new(mu.outputs[0],mx.inputs[0]); nt.links.new(tr.outputs[0],mx.inputs[1]); nt.links.new(gl.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],o.inputs[0])
watch=bpy.data.objects.new('watch',None); sc.collection.objects.link(watch)
def add(ob,m=None):
    if ob.name not in sc.collection.objects: sc.collection.objects.link(ob)
    ob.parent=watch
    if m: ob.data.materials.append(m)
    return ob
def stl(n,m,smooth=35):
    bpy.ops.wm.stl_import(filepath=f'{HERE}/{n}.stl'); ob=bpy.context.object; ob.data.materials.clear(); ob.data.materials.append(m); ob.parent=watch
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(smooth)); return ob
if J:
    nylon=mat('nylon',DS['case'],.56,ior=1.53,bump=((55,55,55),.16,.012)); panel=mat('panel','a09a8f',.42,ior=1.53,bump=((40,40,40),.08,.01)); lower=mat('lower','817c75',.6,ior=1.53,bump=((55,55,55),.16,.012))
    stl('j_plate',nylon); stl('j_band',lower); stl('j_screws',steel); stl('j_dial',dialm); stl('j_crystal',glass); stl('j_crown',steel); stl('j_push',steel); so=stl('j_straps',rubber,50); bv=so.modifiers.new('b','BEVEL'); bv.width=.5; bv.segments=4; bv.limit_method='ANGLE'; bv.angle_limit=math.radians(60); so.modifiers.move(len(so.modifiers)-1,0)
else:
  stl('case_satin',satin); stl('case_polish',polish,60); stl('ring',ringm); stl('crystal',glass); stl('crown',steel); stl('push',steel); stl('straps',rubber,50)
def poly(name,pts,z,h,m,bev=0):
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=h/2; cu.bevel_depth=bev; cu.bevel_resolution=2
    for p in (pts if isinstance(pts[0][0],(list,tuple)) else [pts]):
        s=cu.splines.new('POLY'); s.points.add(len(p)-1); s.use_cyclic_u=True
        for i,(x,y) in enumerate(p): s.points[i].co=(x,y,0,1)
    ob=bpy.data.objects.new(name,cu); ob.location.z=z+h/2; return add(ob,m)
pol=lambda a,r:(r*math.sin(math.radians(a)),r*math.cos(math.radians(a)))
circ=lambda r,n=180,x=0,y=0:[(x+r*math.sin(2*math.pi*i/n),y+r*math.cos(2*math.pi*i/n)) for i in range(n)]
Z=6.86
J or poly('dial',circ(15.6),Z-.4,.4,dialm)
def tick(a,r0,r1,w,m=ink,z=Z,h=.012):
    dx,dy=pol(a+90,w/2); p,q=pol(a,r0),pol(a,r1); poly('t',[(p[0]-dx,p[1]-dy),(q[0]-dx,q[1]-dy),(q[0]+dx,q[1]+dy),(p[0]+dx,p[1]+dy)],z,h,m)
def ringline(r,w,m=ink): poly('r',[circ(r+w/2),circ(r-w/2)],Z,.012,m)
F={}
def text(s,x,y,size,font,m=ink,z=Z,h=.012,rot=0,bev=0,sx=1,spacing=1,offset=0):
    f=F.setdefault(font,bpy.data.fonts.load(font)); cu=bpy.data.curves.new('x','FONT'); cu.body=s; cu.font=f; cu.size=size; cu.extrude=h/2; cu.bevel_depth=bev; cu.bevel_resolution=3; cu.offset=offset; cu.space_character=spacing; cu.align_x='CENTER'
    ob=bpy.data.objects.new('x',cu); sc.collection.objects.link(ob); bpy.context.view_layer.update()
    bb=[Vector(b) for b in ob.bound_box]; cy=(min(b.y for b in bb)+max(b.y for b in bb))/2; cx=(min(b.x for b in bb)+max(b.x for b in bb))/2
    r=math.radians(rot); ob.rotation_euler.z=-r; ob.scale=(sx,1,1); ob.location=(x-(cx*sx*math.cos(r)+cy*math.sin(r)),y-(-cx*sx*math.sin(r)+cy*math.cos(r)),z+h/2+bev); return add(ob,m)
def hand(L,w,a,z,tail,m,style):
    # two sloped faces meeting at a ridge, so each side catches the light differently
    if style=='lance': out=[(-.34,-tail),(-.42,0),(-w*.42,L*.12),(-w,L*.52),(-.12,L),(.12,L),(w,L*.52),(w*.42,L*.12),(.42,0),(.34,-tail)]
    else: out=[(-w*.75,-tail),(-w,0),(-w*.72,L-.9),(0,L),(w*.72,L-.9),(w,0),(w*.75,-tail)]
    n=len(out); v=[(x,y,0) for x,y in out]+[(x,y,.13) for x,y in out]+[(0,y,.27) for x,y in out]
    fs=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+[(n+i,n+(i+1)%n,2*n+(i+1)%n,2*n+i) for i in range(n)]+[tuple(range(n))[::-1]]
    me=bpy.data.meshes.new('hand'); me.from_pydata(v,[],fs); me.update(); ob=bpy.data.objects.new('hand',me); ob.location.z=z; ob.rotation_euler.z=-math.radians(a); add(ob,m)
    if style=='baton': # glowing strip on top
        q=poly('lume',[(-w*.36,L*.32),(-w*.32,L-1.3),(w*.32,L-1.3),(w*.36,L*.32)],z+.2,.09,lume); q.rotation_euler.z=-math.radians(a)
name='/usr/share/fonts/opentype/inter/InterDisplay-Medium.otf'
if J:
    # the track follows the barrel shape. Points run around the window, in mm.
    q=[(10.1,15.35),(12.45,11.9),(14.45,6.6),(15.4,0)]
    def smooth(p):
        o=[]
        for i in range(len(p)-1):
            a,b,c,d=p[max(i-1,0)],p[i],p[i+1],p[min(i+2,len(p)-1)]
            for k in range(12):
                u=k/12; o.append(tuple(.5*(2*b[n]+(c[n]-a[n])*u+(2*a[n]-5*b[n]+4*c[n]-d[n])*u*u+(3*b[n]-a[n]-3*c[n]+d[n])*u**3) for n in(0,1)))
        return o+[p[-1]]
    def shape(s): # the window, s mm smaller all around
        rr=smooth([(x-s,y-(s if i==0 else 0)) for i,(x,y) in enumerate(q)]+[(x-s,-(y-(s if i==0 else 0))) for i,(x,y) in list(enumerate(q))[-2::-1]])
        return rr+[(-x,y) for x,y in rr[::-1]]
    def ray(a,s): # where a line from the center at angle a meets it
        dx,dy=pol(a,1); P=shape(s); best=0
        for (x1,y1),(x2,y2) in zip(P,P[1:]+P[:1]):
            ex,ey=x2-x1,y2-y1; det=ex*dy-ey*dx
            if abs(det)<1e-9: continue
            L=(ex*y1-ey*x1)/det; v=(dx*y1-dy*x1)/det
            if L>0 and -1e-6<=v<=1+1e-6: best=max(best,L)
        return best
    for s in (.75,1.4): poly('r',[shape(s-.025),shape(s+.025)],Z,.012,ink)
    for m in range(60): tick(m*6,ray(m*6,1.4),ray(m*6,.75),.075 if m%5 else .26)
    ringline(7.4,.045)
    for h in range(1,13):
        if h==6: continue
        x,y=pol(h*30,{12:11.9,1:13.9,2:12.7,3:12.0}[min(h if h<=6 else 12-h,6-(h if h<=6 else 12-h)) or 12] if h!=12 else 11.9); text(str(h),x,y,4.3,DS['font'],spacing=.93)
    text('CONDOR',0,5.2,1.05,DS['font'],spacing=1.35)
elif D=='A':
    for m in range(60): tick(m*6,14.0,14.75 if m%5 else 14.95,.09 if m%5 else .26)
    ringline(14.0,.05); ringline(14.75,.05); ringline(8.3,.05)
    for h in range(1,13):
        if h==6: continue
        x,y=pol(h*30,11.35 if h not in(5,7) else 11.5); text(str(h),x,y,4.0 if h not in (5,7) else 3.6,DS['font'],spacing=.93)
    text('CONDOR',0,5.9,1.12,DS['font'],spacing=1.35)
elif D=='B':
    for m in range(60): tick(m*6,14.35,15.05,.1 if m%5 else .3)
    for h in range(1,13):
        if h==6: continue
        x,y=pol(h*30,10.7 if h not in(5,7) else 11.5); s=5.6 if h not in(5,7) else 4.6; rot=0
        text(str(h),x,y,s,DS['font'],rim,h=.16,bev=.03,offset=.10,sx=.86,spacing=.9); text(str(h),x,y,s,DS['font'],lume,z=Z+.17,h=.10,offset=-.10,sx=.86,spacing=.9)
    text('CONDOR',0,5.7,1.0,name,spacing=1.4)
else:
    for m in range(60): tick(m*6,14.45,15.0,.09 if m%5 else .24)
    for h in range(1,12):
        if h==6: continue
        r0,r1=(8.6,13.7) if h not in(5,7) else (11.7,13.7)
        for (w0,w1,m,z,ht) in ((.30,.92,rim,Z,.32),(.10,.60,lume,Z+.3,.06)):
            g=.0 if m is rim else .28; a=h*30; p,q=pol(a,r0+g*1.6),pol(a,r1-g); dx,dy=pol(a+90,w0/2); ex,ey=pol(a+90,w1/2)
            poly('w',[(p[0]-dx,p[1]-dy),(q[0]-ex,q[1]-ey),(q[0]+ex,q[1]+ey),(p[0]+dx,p[1]+dy)],z,ht,m,0)
    text('12',0,11.3,5.4,DS['font'],rim,h=.24,bev=.03,offset=.12,sx=.82,spacing=.9); text('12',0,11.3,5.4,DS['font'],lume,z=Z+.28,h=.06,offset=-.04,sx=.82,spacing=.9)
    text('CONDOR',0,6.4,1.0,name,spacing=1.4)
st='lance' if D in 'AJ' else 'baton'
hand(8.4 if J else 8.9,.62 if D in 'AJ' else .78,304.5,7.35,2.2,handm,st); hand(12.8 if J else 13.3,.5 if D in 'AJ' else .6,54,7.8,2.6,handm,st)
bpy.ops.mesh.primitive_cylinder_add(radius=.85,depth=.95,location=(0,0,7.95),vertices=64); c=bpy.context.object; c.data.materials.append(handm if D in 'AJ' else rim); c.parent=watch; bpy.ops.object.shade_smooth_by_angle(angle=.6)
# ---- set
gm=mat('ground',{'J':'a39a8c','A':'a89f90','B':'a9b2bb','C':'77767a'}[D],.75)
bpy.ops.mesh.primitive_plane_add(size=1200,location=(0,0,-34)); bpy.context.object.data.materials.append(gm)
def area(loc,size,power,tgt=(0,0,5),color=(1,1,1),sy=None):
    l=bpy.data.lights.new('a','AREA'); l.energy=power; l.size=size; l.color=color
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    ob=bpy.data.objects.new('a',l); ob.location=loc; ob.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(ob)
area((-150,-25,105),90,2.9e5,sy=60,color=(1,.97,.93)); area((110,20,70),24,8e4,sy=130,color=(.93,.97,1)); area((0,-120,40),120,1.5e4,sy=20); area((-20,130,50),140,5e4,sy=25)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.55,.57,.6,1); w.node_tree.nodes['Background'].inputs[1].default_value=.16
cd=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cd); sc.collection.objects.link(co); sc.camera=co
loc,tgt,lens={'front':((1.2,-22,300),(1.2,-.5,5),146),'angle':((95,-120,185),(1.5,-1.5,2),134),'close':((70,-95,110),(3,-1,6),120)}[CAM]
co.location=loc; co.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); cd.lens=lens; cd.clip_end=3000
cd.dof.use_dof=CAM!='front'; cd.dof.focus_distance=(Vector(loc)-Vector((0,-3,8))).length; cd.dof.aperture_fstop=.16
sc.render.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=SPP; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=8; c.adaptive_threshold=.02
sc.render.resolution_x=RES; sc.render.resolution_y=int(RES*1.2); sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - High Contrast'
sc.view_settings.exposure=float(os.environ.get('EXP',{'J':'.35','A':'.3','B':'.45','C':'.45'}[D]))
sc.render.filepath=OUT; bpy.ops.render.render(write_still=True)
