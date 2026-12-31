# Design pictures: python scene.py <A|B|C> <front|angle> out.png samples width
import bpy,math,sys,os,numpy as np
from mathutils import Vector
D,CAM,OUT,SPP,RES=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]),int(sys.argv[5])
HERE=os.path.dirname(os.path.abspath(__file__)); T=False
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def hexc(h):
    f=lambda c:c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
    return tuple(f(int(h[i:i+2],16)/255) for i in(0,2,4))+(1,)
def mat(name,color,rough=.4,metal=0,ior=1.5,coat=0,coatr=.03,emit=0,aniso=0,sheen=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; I=b.inputs
    I['Base Color'].default_value=hexc(color); I['Roughness'].default_value=rough; I['Metallic'].default_value=metal; I['IOR'].default_value=ior
    I['Coat Weight'].default_value=coat; I['Coat Roughness'].default_value=coatr; I['Sheen Weight'].default_value=sheen
    if emit: I['Emission Color'].default_value=hexc(color); I['Emission Strength'].default_value=emit
    if aniso:
        I['Anisotropic'].default_value=aniso; t=m.node_tree.nodes.new('ShaderNodeTangent'); t.direction_type='RADIAL'; t.axis='Z'; m.node_tree.links.new(t.outputs[0],I['Tangent'])
    return m
class N: # small helper to wire up a shader
    def __init__(s,m): s.t=m.node_tree; s.b=s.t.nodes['Principled BSDF']
    def n(s,k,**p):
        x=s.t.nodes.new('ShaderNode'+k)
        for a,v in p.items():
            if a.startswith('i_'): x.inputs[int(a[2:])].default_value=v
            else: setattr(x,a,v)
        return x
    def l(s,a,b): s.t.links.new(a,b)
    def math(s,op,a,b=None,c=None):
        x=s.n('Math',operation=op)
        for i,v in enumerate((a,b,c)):
            if v is None: continue
            if isinstance(v,(int,float)): x.inputs[i].default_value=v
            else: s.l(v,x.inputs[i])
        return x.outputs[0]
    def bump(s,h,strength,dist,to='Normal'):
        x=s.n('Bump'); x.inputs['Strength'].default_value=strength; x.inputs['Distance'].default_value=dist; s.l(h,x.inputs['Height']); s.l(x.outputs[0],s.b.inputs[to])
    def ramp(s,f,stops,to='Base Color',interp='LINEAR'):
        r=s.n('ValToRGB'); e=r.color_ramp; e.interpolation=interp
        while len(e.elements)<len(stops): e.elements.new(.5)
        for q,(p,c) in zip(e.elements,stops): q.position=p; q.color=hexc(c)
        s.l(f,r.inputs[0]); s.l(r.outputs[0],s.b.inputs[to]); return r
def link(ob,m=None,sm=None):
    if ob.name not in sc.collection.objects: sc.collection.objects.link(ob)
    if m: ob.data.materials.append(m)
    if sm is not None:
        bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active=ob; bpy.ops.object.shade_smooth_by_angle(angle=math.radians(sm))
    return ob
def mesh(name,v,f,m,sm=35,uv=None):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(map(float,p)) for p in v],[],f); me.update()
    if uv is not None:
        u=me.uv_layers.new(name='u')
        for lp in me.loops: u.data[lp.index].uv=uv[lp.vertex_index]
    return link(bpy.data.objects.new(name,me),m,sm)
# ---------------- outlines, as a distance from the center at each angle
NA=720; TH=np.linspace(0,2*math.pi,NA,endpoint=False); SX,CY=np.sin(TH),np.cos(TH)
def barrel(half,end,Y,p,power=2.1,crown=.35):
    out=[]
    for s,c in zip(abs(SX),abs(CY)):
        lo,hi=0,60
        for _ in range(40):
            m=(lo+hi)/2
            if s*m<half-(half-end)*min(1.6,c*m/Y)**power: lo=m
            else: hi=m
        r1=lo; r2=(Y+crown*(1-min(1,(s/max(c,1e-6)*Y/end))**2))/max(c,1e-6) if c>1e-3 else 1e6
        out.append((r1**-p+r2**-p)**(-1/p))
    return np.array(out)
def sup(a,b,n): return ((abs(SX)/a)**n+(abs(CY)/b)**n)**(-1/n)
circ=lambda r:np.full(NA,float(r))
def rings(name,rs,m,sm=30,cap0=False,cap1=False):  # rs: list of (radius by angle, height by angle)
    v=[];f=[]
    for r,z in rs:
        z=np.broadcast_to(z,(NA,)); v+=[(r[i]*SX[i],r[i]*CY[i],z[i]) for i in range(NA)]
    for k in range(len(rs)-1):
        for i in range(NA):
            j=(i+1)%NA; f.append((k*NA+i,(k+1)*NA+i,(k+1)*NA+j,k*NA+j))
    if cap0: f.append(tuple(range(NA)))
    if cap1: f.append(tuple((len(rs)-1)*NA+i for i in range(NA))[::-1])
    return mesh(name,v,f,m,sm)
pol=lambda a,r:(r*math.sin(math.radians(a)),r*math.cos(math.radians(a)))
def poly(pts,z,h,m,bev=0):
    cu=bpy.data.curves.new('p','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=max(0,h/2-bev); cu.bevel_depth=bev; cu.bevel_resolution=1; cu.offset=-bev
    for p in (pts if isinstance(pts[0][0],(list,tuple)) else [pts]):
        s=cu.splines.new('POLY'); s.points.add(len(p)-1); s.use_cyclic_u=True
        for i,(x,y) in enumerate(p): s.points[i].co=(x,y,0,1)
    ob=bpy.data.objects.new('p',cu); ob.location.z=z+h/2; return link(ob,m)
def bar(a,r0,r1,w0,w1,z,h,m,bev=0):
    p,q=pol(a,r0),pol(a,r1); dx,dy=pol(a+90,w0/2); ex,ey=pol(a+90,w1/2)
    return poly([(p[0]-dx,p[1]-dy),(q[0]-ex,q[1]-ey),(q[0]+ex,q[1]+ey),(p[0]+dx,p[1]+dy)],z,h,m,bev)
def glyph(s,font,box,rot,z,h,m,taper=0,bev=.06,offset=0,space=1):
    # a number stretched to fill a box, wider at the top or bottom, with a real beveled edge
    cx,cy,w,ht=box; cu=bpy.data.curves.new('g','FONT'); cu.body=s; cu.font=bpy.data.fonts.load(font,check_existing=True); cu.size=10; cu.space_character=space; cu.resolution_u=8
    ob=bpy.data.objects.new('g',cu); sc.collection.objects.link(ob); bpy.context.view_layer.update()
    bb=[Vector(b) for b in ob.bound_box]; x0,x1=min(b.x for b in bb),max(b.x for b in bb); y0,y1=min(b.y for b in bb),max(b.y for b in bb)
    ky=ht/(y1-y0); kx=w/(x1-x0) if w else ky; k=(kx*ky)**.5
    cu.offset=offset/k; cu.extrude=max(.001,h/2-bev); cu.bevel_depth=bev/k; cu.bevel_resolution=1; bpy.context.view_layer.update()
    me=bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(ob)
    zs=[v.co.z for v in me.vertices]; zl,zh=min(zs),max(zs); r=math.radians(rot)
    for v in me.vertices:
        x=(v.co.x-(x0+x1)/2)*kx; y=(v.co.y-(y0+y1)/2)*ky; x*=1+taper*y/ht
        v.co=(cx+x*math.cos(r)-y*math.sin(r),cy+x*math.sin(r)+y*math.cos(r),z+(v.co.z-zl)/(zh-zl)*h)
    return link(bpy.data.objects.new('g',me),m,25)
# ---------------- materials
steel=mat('steel','d4d7db',.13,1); white=mat('white','f3f5f7',.34,coat=.4); lume=mat('lume','d9f0ff',.5,emit=.18)
glow=mat('glow','eafaff',.5,emit=float(os.environ.get('GLOW','5')))
glass=bpy.data.materials.new('glass'); glass.use_nodes=True; q=N.__new__(N); q.t=glass.node_tree; q.t.nodes.clear()
o=q.n('OutputMaterial'); mx=q.n('MixShader'); tr=q.n('BsdfTransparent'); gl=q.n('BsdfGlossy'); gl.inputs['Roughness'].default_value=.005; fr=q.n('Fresnel'); fr.inputs[0].default_value=1.5
fac=q.math('MULTIPLY',fr.outputs[0],.35); q.l(fac,mx.inputs[0]); q.l(tr.outputs[0],mx.inputs[1]); q.l(gl.outputs[0],mx.inputs[2]); q.l(mx.outputs[0],o.inputs[0])
def sunray(name,stops,metal=.75,rough=.3,R=17,lines=None):
    m=mat(name,'ffffff',rough,metal,aniso=.75,coat=.35); s=N(m); g=s.n('NewGeometry'); x=s.n('SeparateXYZ'); s.l(g.outputs['Position'],x.inputs[0])
    r=s.math('SQRT',s.math('ADD',s.math('MULTIPLY',x.outputs[0],x.outputs[0]),s.math('MULTIPLY',x.outputs[1],x.outputs[1])))
    s.ramp(s.math('DIVIDE',r,R),stops)
    a=s.math('ARCTAN2',x.outputs[1],x.outputs[0]); no=s.n('TexNoise',noise_dimensions='1D'); no.inputs['Scale'].default_value=95; no.inputs['Detail'].default_value=4; s.l(a,no.inputs['W'])
    s.bump(no.outputs[0],.12,.05); return m
def contours(name,base,line,hi,freq,seed,rough=.24,coat=1,terrain=1.0,xy=.085,thin=.30,metal=0):
    # stacked colored sheets: a curved surface cuts through them and shows lines like a slope map
    m=mat(name,base,rough,metal,coat=coat); s=N(m); g=s.n('NewGeometry'); x=s.n('SeparateXYZ'); s.l(g.outputs['Position'],x.inputs[0])
    mp=s.n('Mapping'); mp.inputs['Scale'].default_value=(xy,xy,0); mp.inputs['Location'].default_value=(seed,seed*1.7,0); s.l(g.outputs['Position'],mp.inputs[0])
    no=s.n('TexNoise'); no.inputs['Scale'].default_value=1; no.inputs['Detail'].default_value=.6; s.l(mp.outputs[0],no.inputs[0])
    f=s.math('ADD',s.math('MULTIPLY',x.outputs[2],freq),s.math('MULTIPLY',no.outputs[0],terrain*freq)); fr=s.math('FRACT',f)
    e=.05; s.ramp(fr,[(0,base),(1-thin-e,hi),(1-thin,line),(1-e,line),(1,base)]); return m,f,s
exec(open(HERE+'/barrel.py').read())
# ---------------- the screen: the real page from the simulator, glowing through the dial
px=open(HERE+'/px.txt').read().split('\n') if os.environ.get('LIT') else []; u=.157
for j,row in enumerate(px if os.environ.get('LIT') else []):
    i=0
    while i<len(row):
        if row[i]=='#':
            k=i
            while k<len(row) and row[k]=='#': k+=1
            x0,x1=-5.024+i*u,-5.024+k*u; y=-7-j*u; poly([(x0,y-u),(x1,y-u),(x1,y),(x0,y)],Z+.012,.012,glow); i=k
        else: i+=1
# ---------------- set
gm=mat('ground',BG,.6); s=N(gm); tc=s.n('TexCoord'); no=s.n('TexNoise'); no.inputs['Scale'].default_value=.05; no.inputs['Detail'].default_value=6; s.l(tc.outputs['Object'],no.inputs[0]); s.bump(no.outputs[0],.25,4)
bpy.ops.mesh.primitive_plane_add(size=1600,location=(0,0,-32)); bpy.context.object.data.materials.append(gm)
def area(loc,size,power,tgt=(0,0,5),color=(1,1,1),sy=None):
    l=bpy.data.lights.new('a','AREA'); l.energy=power; l.size=size; l.color=color
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    ob=bpy.data.objects.new('a',l); ob.location=loc; ob.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(ob)
area((-130,60,120),70,2.6e5,sy=70,color=(1,.98,.95)); area((130,40,60),16,9e4,sy=150); area((20,-140,45),150,3.5e4,sy=14); area((-60,150,40),160,7e4,sy=18,color=(.9,.95,1))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.6,.64,.7,1); w.node_tree.nodes['Background'].inputs[1].default_value=.5; area((0,0,260),200,1.5e5)
cd=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cd); sc.collection.objects.link(co); sc.camera=co
loc,tgt,lens={'front':((.9,-24,300),(.9,-.4,5),172),'angle':((78,-128,190),(.2,-2.2,3),146)}[CAM]
co.location=loc; co.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); cd.lens=lens; cd.clip_end=4000
if CAM=='angle': co.rotation_euler.rotate_axis('Z',math.radians(-10))
cd.dof.use_dof=CAM!='front'; cd.dof.focus_distance=(Vector(loc)-Vector((0,-3,8))).length; cd.dof.aperture_fstop=.2
sc.render.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=SPP; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=6; c.adaptive_threshold=.03; sc.render.threads_mode='FIXED'; sc.render.threads=int(os.environ.get('THR','4'))
sc.render.resolution_x=RES; sc.render.resolution_y=int(RES*1.2); sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - High Contrast'; sc.view_settings.exposure=float(os.environ.get('EXP','.12'))
sc.render.filepath=OUT; bpy.ops.render.render(write_still=True)
