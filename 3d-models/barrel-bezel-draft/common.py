def hand(L,w,a,z,tail,m,lm,inset=.3,start=.3):
    out=[(-w*.55,-tail),(-w*.75,L*.18),(-w,L*.74),(0,L),(w,L*.74),(w*.75,L*.18),(w*.55,-tail)]; n=len(out)
    v=[(x,y,0) for x,y in out]+[(x,y,.12) for x,y in out]+[(x*.72,y*(.985 if y>0 else .95),.26) for x,y in out]
    f=[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for k in (0,1) for i in range(n)]+[tuple(range(n))[::-1],tuple(2*n+i for i in range(n))]
    ob=mesh('hand',v,f,m,20); ob.location.z=z; ob.rotation_euler.z=-math.radians(a)
    q=poly([(-w*.34,L*start),(-w*.55,L*.73),(0,L*.93),(w*.55,L*.73),(w*.34,L*start)],z+.24,.05,lm); q.rotation_euler.z=-math.radians(a)
def cap(r,z0,z1,m):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=z1-z0,location=(0,0,(z0+z1)/2),vertices=96); c=bpy.context.object; c.data.materials.append(m); b=c.modifiers.new('b','BEVEL'); b.width=.12; b.segments=3; bpy.ops.object.shade_smooth_by_angle(angle=.6)
def crown(x,r,L,m,trim,z=5.35,teeth=22):
    v=[];f=[];n=teeth*8; prof=[(0,r-.5),(.35,r),(L-.5,r),(L-.12,r-.35),(L,r-.75)]
    for d,rr in prof:
        for i in range(n):
            g=.17*(1 if (i%8) in(0,1,2) else 0)*(rr>=r-.01); a=2*math.pi*i/n; v.append((x+d,(rr-g)*math.cos(a),z+(rr-g)*math.sin(a)))
    for k in range(len(prof)-1):
        for i in range(n): f.append((k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i))
    f.append(tuple((len(prof)-1)*n+i for i in range(n))); mesh('crown',v,f,m,40)
    bpy.ops.mesh.primitive_cylinder_add(radius=r*.5,depth=.12,location=(x+L+.03,0,z),rotation=(0,math.pi/2,0),vertices=64); bpy.context.object.data.materials.append(trim)
    bpy.ops.mesh.primitive_cylinder_add(radius=1.5,depth=3,location=(x-1,0,z),rotation=(0,math.pi/2,0),vertices=48); bpy.context.object.data.materials.append(trim)
def pusher(a,r,m,trim,z=4.9,l=5.4,h=2.7,out=1.5):
    for (ll,hh,x0,x1,mm,b) in ((l+1.1,h+.9,r-3,r+.25,trim,.25),(l,h,r-3,r+out,m,.55)):
        bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,0)); c=bpy.context.object; c.scale=(x1-x0,ll,hh); bpy.ops.object.transform_apply(scale=True)
        e=math.radians(a); c.location=((x0+x1)/2*math.cos(e),(x0+x1)/2*math.sin(e),z); c.rotation_euler.z=e; c.data.materials.append(mm); q=c.modifiers.new('b','BEVEL'); q.width=b; q.segments=4; bpy.ops.object.shade_smooth_by_angle(angle=.7)
def strap(sgn,y0,z0,w0,w1,t,m,stitch=None,pad=.9,drop=14,R=27,inset=1.7):
    # one end of the band: tapered, slightly padded, curving down around the wrist
    n=70; L=60; pts=[]; y,z,a=y0,z0,math.radians(drop)
    for i in range(n+1):
        pts.append((y,z,a)); d=L/n; a+=d/R*(1.15 if i<30 else .8); y+=d*math.cos(a); z-=d*math.sin(a)
    W=lambda i:w1+(w0-w1)*max(0,1-i/(n*.62))**1.5
    prof=[]; K=24
    for k in range(K+1):
        x=-1+2*k/K; prof.append((x,t/2+pad*(1-abs(x)**4)-.35*abs(x)**14))
    prof=[(-1,-t/2)]+prof+[(1,-t/2)]; P=len(prof); v=[];uv=[];f=[]
    for i,(y,z,a) in enumerate(pts):
        for x,h in prof: v.append((x*W(i)/2,sgn*(y+h*math.sin(a)),z+h*math.cos(a))); uv.append((x*W(i)/2,i*L/n))
    for i in range(n):
        for k in range(P): f.append((i*P+k,i*P+(k+1)%P,(i+1)*P+(k+1)%P,(i+1)*P+k))
    mesh('strap',v,f,m,50,uv)
    if stitch:
        for sx in (-1,1):
            q=1.2
            while q<L-2:
                i=q/L*n; i0=int(i); y,z,a=pts[i0]; fx=i-i0; y2,z2,_=pts[min(n,i0+1)]; y+=(y2-y)*fx; z+=(z2-z)*fx
                xx=1-inset/(W(i0)/2); h=t/2+pad*(1-xx**4)+.02
                bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=1,location=(sx*xx*W(i0)/2,sgn*(y+h*math.sin(a)),z+h*math.cos(a))); c=bpy.context.object; c.scale=(.2,.85,.17); c.rotation_euler=(-sgn*a,0,0); c.data.materials.append(stitch); bpy.ops.object.shade_smooth(); q+=2.5
def fabric(m,sx,sy,strength,dist):
    s=N(m); u=s.n('UVMap'); x=s.n('SeparateXYZ'); s.l(u.outputs[0],x.inputs[0])
    a=s.math('SINE',s.math('ADD',s.math('MULTIPLY',x.outputs[0],sx),s.math('MULTIPLY',x.outputs[1],sy))); b=s.math('SINE',s.math('SUBTRACT',s.math('MULTIPLY',x.outputs[0],sx),s.math('MULTIPLY',x.outputs[1],sy)))
    s.bump(s.math('MULTIPLY',a,b),strength,dist); return m
