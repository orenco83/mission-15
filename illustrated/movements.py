"""Additional studies. Run python movements.py [slug ...] from illustrated/."""
import sys
import render as r
from render import (add, mix, point, stroke, poly, dot, leg, shirt, face, arm, tan,
                    shade, navy, ink, dark, mint, cream, teal, THIGH, SHIN, TORSO,
                    UPPER, LOWER, ImageDraw, Popen, PIPE, hypot, sqrt, atan2, sin, cos, pi)

def bend(a,b,x,y,sign):
    """Two segments in the viewing plane. Clamp a fully extended limb."""
    d=max(.01,hypot(b[0]-a[0],b[1]-a[1]))
    m=(d*d+x*x-y*y)/(2*d)
    return point(mix(a,b,m/d),sqrt(max(0,x*x-m*m)),atan2(b[1]-a[1],b[0]-a[0])+sign*pi/2)

def knee(h,a): return bend(h,a,THIGH,SHIN,1)
def straight(s,w,far=False,plant=False):
    arm(s,mix(s,w,UPPER/(UPPER+LOWER)),w,far,plant)
    if plant: stroke(shade if far else tan,w,add(w,-26,5),7,5)

def wall(x):
    poly('#b8cec1',(x,5),(x+12,5),(x+12,355),(x,355))
    stroke(cream,(x,6),(x,354),3)

def front(name,u,turn,t):
    # Front projection with a weight shift toward the planted foot.
    splay=86*u if name=='step-jacks' else 0
    h=(320-turn*splay*.16,152+3*u+14*(splay/86)**2)
    s=add(h,0,-TORSO)
    crunch=name=='standing-cross-body-crunches'
    if crunch: s=add(s,turn*17*u,21*u)
    for i in (-1,1):
        moving=i==turn
        hip=add(h,18*i,0)
        a=(320+i*(22+(splay if moving else 0)),336-(12*sin(pi*u) if moving and splay else 0))
        k=mix(hip,a,.505)
        if moving and crunch:
            k=add(k,-i*32*u,-99*u)
            a=add(k,i*13,89)
        leg(hip,k,a,False,0 if i<0 else None)
    shirt(h,s,True)
    face(s,-pi/2+(.18*turn*u if crunch else 0),True)
    for i in (-1,1):
        root=add(s,i*33,0)
        if crunch:
            w=add(s,i*26,-39+27*(u if i!=turn else 0))
            e=mix(add(s,i*78,-9),add(s,-i*14,42),u if i!=turn else 0)
            arm(root,e,w,False,True)
            dot(tan,w,9)
        elif name=='deep-breathing':
            e=add(root,i*(9+3*u),59)
            w=add(s,i*10,69-6*u)
            arm(root,e,w,False,True)
            stroke(tan,w,add(w,-i*9,3),8)
        else:
            angle=pi/2-i*(.21+3.04*u) if name=='step-jacks' else pi/2-i*(pi/2+.17*sin(4*pi*t))
            e=point(root,UPPER-3*u if not splay else UPPER,angle)
            straight(root,point(e,LOWER,angle-i*.06))

def standing(name,u,turn,t):
    h=(338,153)
    ang=-pi/2
    if name=='wall-sit':
        wall(406)
        h=(379,239)
    if name=='calf-raises': h=add(h,-12*u,-19*u)
    if name=='wall-push-ups':
        wall(211)
        ang-=.35+.165*u
        h=point((415,336),184,ang)
    if name=='reverse-lunges':
        h=add(h,52*u,82*u)
        ang-=.16*u
    if name=='hip-flexor-stretch': h=(334-5*u,249)
    if name=='shadow-boxing': h=add(h,-7*u,9)
    s=point(h,TORSO,ang)
    if name in ('wall-sit','hip-flexor-stretch'): s=add(s,0,-2*u)
    for far in (True,False):
        side=-1 if far else 1
        active=side==turn
        dx=-13 if far else 0
        dy=-5 if far else 0
        a=(338+dx,336+dy)
        angle=0
        hip=add(h,dx,dy)
        root=add(s,dx,dy)
        if name=='wall-sit': a=(278+dx,336+dy)
        if name=='wall-push-ups':
            a=(415+dx,336+dy)
            k=mix(hip,a,.505)
        elif name=='hip-flexor-stretch':
            a=(426,332) if far else (232,336)
            k=(336,337) if far else (239,249)
            angle=-1.36 if far else 0
        elif name=='high-knee-march' and active:
            k=point(hip,THIGH,pi/2+1.47*u)
            a=add(k,8*u,90)
        elif name=='calf-raises':
            angle=-.65*u
            a=point((a[0]-31,a[1]+16),35,angle-.477)
            k=mix(hip,a,.505)
        else:
            if name=='easy-walking':
                a=add(a,side*46*cos(2*pi*t),-7-24*max(0,side*sin(2*pi*t)))
            if name=='shadow-boxing': a=add(a,side*46,0)
            if name=='reverse-lunges' and active:
                step=min(1,u*1.8)
                a=add(a,153*step,-17*step-19*sin(pi*step))
                angle=-1.23*step
            k=knee(hip,a)
        leg(hip,k,a,far,angle)
        if not far:
            shirt(h,s)
            face(s,ang)
        if name=='wall-push-ups':
            w=(221,96+dy)
            e=bend(root,w,UPPER,LOWER,-1)
            arm(root,e,w,far,True)
            stroke(tan,w,add(w,-2,-24),7,5)
        elif name=='shadow-boxing':
            w=add(root,-36-84*(u if active else 0),-22+10*u)
            e=bend(root,w,UPPER,LOWER,-1)
            arm(root,e,w,far,True)
            dot(tan,w,12)
        elif name in ('hip-flexor-stretch','reverse-lunges'):
            arm(root,add(root,37,55),add(root,1,98),far,True)
            dot(tan,add(root,0,98),9)
        elif name=='wall-sit':
            straight(root,add(root,-119,6),far)
        else:
            swing=side*.42*cos(2*pi*t) if name=='easy-walking' else 0
            if name=='high-knee-march': swing=(-.69 if active else 1.04)*u
            e=point(root,UPPER,1.66+swing)
            arm(root,e,point(e,LOWER,1.9+swing+(.6 if name=='high-knee-march' else 0)),far)

def taps(u,turn):
    # Three-quarter view separates the shoulders. Draw the crossing arm last.
    for far in (True,False):
        hip=(310,240) if far else (334,252)
        ankle=(443,309) if far else (487,320)
        leg(hip,mix(hip,ankle,.505),ankle,far,-1.08)
    s=(236+turn*4*u,212)
    shirt((321,245),s)
    stroke(teal,add(s,-30,-4),add(s,27,5),21)
    stroke(mint,add(s,-24,11),add(s,27,20),4)
    face(add(s,-13,-9),-2.76)
    for i in (turn,-turn):
        root=add(s,32*i,6*i)
        q=u if i==-turn else 0
        w=(236+41*i,341+5*i)
        hand=mix(w,add(s,-i*22,15-i*5),q)
        e=add(mix(root,hand,.5),i*23*q,44*q)
        arm(root,e,hand,False,True)
        stroke(tan,hand,add(hand,-18*(1-q)-i*9*q,5-11*q),7,6)
        dot(r.light,hand,3)

def floor(name,u,turn,t):
    if name=='shoulder-taps':
        return taps(u,turn)
    quad=name in ('bird-dogs','cat-cow','thoracic-rotations')
    plank=name=='forearm-plank'
    a=(471,318)
    ang=-pi+(.14 if plank else .34)
    h=point(a,184,ang)
    s=point(h,105,ang)
    if quad: h,s=(365,239),(260,223)
    if plank: s=add(s,0,-2*u)
    if name=='cat-cow':
        arch=2*u-1
        ang=-pi+.18-.52*arch
    for far in (True,False):
        active=(-1 if far else 1)==turn
        def offset(p):return add(p,-14,-5) if far else p
        hip,root=offset(h),offset(s)
        ankle=offset(a)
        k=mix(hip,ankle,.505)
        angle=-1.08
        if quad:
            q=u if name=='bird-dogs' and active else 0
            k=point(hip,THIGH,pi/2*(1-q))
            ankle=point(k,SHIN,.1*(1-q))
            angle=-2.85+1.5*q
            ankle=add(ankle,0,-14*sin(pi*q))
        if name=='slow-mountain-climbers' and active:
            ankle=add(ankle,-141*u,-19*u-30*sin(pi*u))
            k=knee(hip,ankle)
        leg(hip,k,ankle,far,angle)
        if not far:
            if name=='cat-cow':
                pts=[add(mix(s,h,i/16),0,-arch*21*sin(pi*i/16)) for i in range(17)]
                for j in range(16): stroke(teal,pts[j],pts[j+1],27-j*.4)
                stroke(mint,add(pts[3],0,-23),add(pts[3],0,23),3)
            else: shirt(h,s)
            face(s,ang)
        w=(root[0],345+(-5 if far else 0))
        if plank:
            e=add(root,0,64)
            arm(root,e,add(e,-58,0),far)
        elif name=='bird-dogs' and not active:
            straight(root,point(root,123,pi/2+pi*u/2),far,True)
            end=point(root,123,pi/2+pi*u/2)
            stroke(tan,end,add(end,-23,4*(1-u)),6)
        elif name=='thoracic-rotations' and not far:
            e=add(root,-31,52-108*u)
            arm(root,e,add(root,-43,-13),False,True)
            dot(tan,add(root,-43,-13),9)
        else: straight(root,w,far,True)

def back(name,u,turn,t):
    # Supine view, left-facing head with the face turned toward the ceiling.
    s=(214,321)
    if name=='heel-taps': s=(224+12*u,292)
    h=point(s,105,-.52*u if name=='glute-bridges' else 0)
    for far in (True,False):
        active=(-1 if far else 1)==turn
        off=(-12,-5) if far else (0,0)
        hip,root=add(h,*off),add(s,*off)
        a=add((412 if name=="heel-taps" else 438,335),*off)
        k=bend(hip,a,THIGH,SHIN,-1)
        angle=None
        if name=='dead-bugs':
            q=u if active else 0
            k=point(hip,THIGH,-1.57+1.36*q)
            a=point(k,SHIN,.03*q)
            angle=1.45
        leg(hip,k,a,far,angle)
        if not far:
            shirt(h,s)
            face(s,-pi+.37 if name=='heel-taps' else -pi,up=True)
        if name=='dead-bugs':
            straight(root,point(root,124,-pi/2-(1.32*u if not active else 0)),far)
        else:
            if name=='heel-taps':
                root=add(root,46*u if active else 0,13)
            straight(root,add(root,122,345-root[1]+off[1]),far)

def seated(name,u,turn,t):
    if name=='side-plank':
        a=(485,335)
        h=point(a,184,-pi+.28)
        s=point(h,105,-pi+.28+.018*u)
        for i in (-1,1):
            hip=add(h,0,16*i)
            foot=add(a,0,11*i-11)
            leg(hip,mix(hip,foot,.5),foot,i==1,-1.56)
        # Rotate a front-view torso and face with the plank axis.
        v=(s[0]-9,s[1]+31)
        e=(v[0],344)
        arm(v,e,add(e,-58,0),True)
        poly(teal,add(s,10,-32),add(h,7,-27),add(h,-7,27),add(s,-10,32))
        stroke(mint,add(s,29,-26),add(s,14,32),3)
        face(s,-pi+.28,True)
        arm(add(s,9,-30),add(s,70,-45),add(h,0,-25),False,True)
        return
    h=(404,328)
    s=point(h,TORSO,-2.04-.03*u)
    leg(h,(321,289),(388,331),True)
    leg(h,(311,339),(220,340),False,1.33)
    shirt(h,s)
    face(s,-2.04)
    straight(s,add(s,-96,77))

def prone(u):
    # Overhead view on a full-length mat.
    poly('#427977',(24,28),(616,28),(616,372),(24,372))
    h,s=(372,200),(267,200)
    for i in (-1,1):
        hip=add(h,0,i*17)
        leg(hip,add(hip,91,i*6),add(hip,181,i*10),False,-pi/2)
    poly(teal,(259,162),(354,174),(374,171),(374,229),(354,226),(259,238))
    stroke(mint,(284,166),(284,234),4)
    stroke(shade,s,(224,200),12)
    dot(tan,(222,200),17,23)
    dot(ink,(218,200),25,20)
    for i in (-1,1):
        root=add(s,0,33*i)
        straight(root,point(root,122,i*(2.39-.82*u)))

def burpee(t):
    # Key contacts in order: squat, plant hands, step one foot then the other.
    keys=[(0,337,152,334,47,337,337),(.20,385,241,309,168,337,337),
          (.31,311,207,210,222,337,337),(.43,299,257,200,222,337,472),
          (.50,299,257,200,222,472,472)]
    t=min(t,1-t)
    for left,right in zip(keys,keys[1:]):
        if t<=right[0]: break
    f=(1-cos(pi*(t-left[0])/(right[0]-left[0])))/2
    _,x,y,v,z,front,rear=mix(left,right,f)
    h,s=(x,y),(v,z)
    ang=atan2(z-y,v-x)
    for far in (True,False):
        off=(-12,-5) if far else (0,0)
        foot=rear if far else front
        q=(foot-337)/135
        a=add((foot,336-18*q-20*sin(pi*q)),*off)
        hip=add(h,*off)
        leg(hip,knee(hip,a),a,far,-1.08*q)
        if not far:
            shirt(h,s)
            face(s,ang)
        root=add(s,*off)
        if t<.31:
            w=point(root,124,1.7+1.05*sin(pi*t/.31))
            w=mix(w,(200+off[0],345+off[1]),max(0,(t-.20)/.11))
            straight(root,w,far,t>.275)
        else: straight(root,(200+off[0],345+off[1]),far,True)

groups={
    front:'step-jacks standing-cross-body-crunches deep-breathing shoulder-mobility',
    standing:'wall-push-ups calf-raises high-knee-march reverse-lunges wall-sit easy-walking hip-flexor-stretch shadow-boxing',
    floor:'shoulder-taps bird-dogs forearm-plank slow-mountain-climbers cat-cow thoracic-rotations',
    back:'dead-bugs glute-bridges heel-taps',
    seated:'side-plank hamstring-stretch',
    prone:'prone-y-t-raises',burpee:'step-back-burpees'}
moves={n:fn for fn,names in groups.items() for n in names.split()}
alternate='step-jacks standing-cross-body-crunches high-knee-march reverse-lunges shadow-boxing shoulder-taps bird-dogs slow-mountain-climbers dead-bugs heel-taps'.split()
def frame(n,t):
    fn=moves[n]
    img=bg.copy()
    r.d=ImageDraw.Draw(img)
    scale=.75 if n=='step-jacks' else .86 if fn in (front,standing,burpee) else 1
    # Native 960x600 video, high-resolution drawing coordinates.
    r.scale=.5*scale
    r.origin=(160*(1-scale),177*(1-scale))
    u=(1-cos(2*pi*t*(2 if n in alternate else 1)))/2
    if fn==burpee: fn(t)
    elif fn==prone: fn(u)
    else: fn(n,u,1 if t<.5 else -1,t)
    return img

bg=r.bg.resize((960,600))
def encode(n):
    count=180 if n in alternate or n=='step-back-burpees' else 120
    with Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','960x600',
                '-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p',
                '-movflags','+faststart',n+'.mp4'],stdin=PIPE) as proc:
        for i in range(count):proc.stdin.write(frame(n,i/count).tobytes())
    if proc.returncode: raise SystemExit(proc.returncode)

if __name__=='__main__':
    for n in sys.argv[1:] or moves: encode(n)
