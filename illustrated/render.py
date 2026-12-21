"""Render original Mission 15 loops with Pillow and FFmpeg. Run inside illustrated/."""
from math import sin, cos, pi, atan2, sqrt, hypot
from subprocess import Popen, PIPE
from PIL import Image, ImageDraw

ink, navy, blue = '#142f42','#234562','#315978'
tan, shade, light = '#cc7145','#9f4b33','#ef9458'
teal, dark, mint = '#05877c','#04625f','#8ddcca'
cream = '#fff9e6'

def add(p,x,y): return p[0]+x,p[1]+y
def mix(a,b,t): return tuple(x+(y-x)*t for x,y in zip(a,b))
def point(a,r,t): return add(a,r*cos(t),r*sin(t))
def xy(p): return tuple(round((x*scale+offset)*3) for x,offset in zip(p,origin))
def poly(c,*ps): d.polygon([xy(p) for p in ps],fill=c)
def dot(c,p,r,h=None):
    h=h or r
    d.ellipse([xy(add(p,-r,-h)),xy(add(p,r,h))],fill=c)
def stroke(c,a,b,r,s=None):
    s=s or r
    t=atan2(b[1]-a[1],b[0]-a[0])+pi/2
    poly(c,point(a,r,t),point(b,s,t),point(b,-s,t),point(a,-r,t))
    dot(c,a,r)
    dot(c,b,s)
# Shared anatomical lengths in model units, independent of camera scale.
TORSO, THIGH, SHIN, UPPER, LOWER = 105, 93, 91, 66, 58

def elbow(s,w):
    d=hypot(w[0]-s[0],w[1]-s[1])
    assert abs(UPPER-LOWER) <= d <= UPPER+LOWER
    along=(UPPER**2-LOWER**2+d*d)/(2*d)
    return point(mix(s,w,along/d),sqrt(UPPER**2-along**2),
                 atan2(w[1]-s[1],w[0]-s[0])-pi/2)

def landscape():
    dot('#ffb079',(478,130),83)
    for x,y,w,h,c in [(130,347,288,149,'#d7e6d8'),(560,374,301,158,'#afcfc1'),
                       (38,388,323,122,'#87b7ac'),(522,422,321,135,'#659990')]:
        dot(c,(x,y),w,h)
    poly('#efe9d6',(0,322),(640,322),(640,400),(0,400))
    for x,f in [(0,1),(640,-1)]:
        root=(x+f*13,329)
        for i in range(5):
            t=-pi/2+f*(i*.33-.3)
            a=point(root,112-i*13,t)
            poly('#326e67' if i%2 else '#49887a',root,point(mix(root,a,.55),14,t-1.57),
                 point(mix(root,a,.82),10,t-1.57),a,point(mix(root,a,.7),11,t+1.57))
    dot('#dddbc4',(320,367),273,13)
    poly('#255560',(60,369),(580,369),(558,334),(82,334))
    poly('#427977',(60,365),(580,365),(558,332),(82,332))
    stroke('#82b6a7',(87,359),(553,359),1)

def face(s,t,front=False,up=False):
    h=point(s,48,t)
    def p(x,y): return point(point(h,-x if up else x,t+pi/2),-y,t)
    stroke(shade,s,p(3,10),12)
    stroke(tan,p(0,-5),p(0,8),19,16)
    if not front: poly(tan,p(-14,-3),p(-21,9),p(-10,10))
    for x in ([-7,7] if front else [-12]):
        stroke(ink,p(x-2,0),p(x+2,0),1)
        dot(ink,p(x,4),1.3)
    stroke(shade,p(-4 if front else -13,14),p(3 if front else -8,14),.9)
    for x,y,r in [(-12,-13,10),(-5,-18,11),(5,-17,11),(13,-11,10),(15,-4,6)]:
        dot(ink,p(x,y),r)
    if not front:
        stroke(ink,p(9,-9),p(14,8),7,5)
        dot(light,p(4,6),4)
    stroke(navy,p(-12,-16),p(-6,-20),1.6)

def arm(s,e,w,far=False,planted=False):
    c=shade if far else tan
    stroke(c,s,mix(s,e,.42),15,13)
    stroke(c,mix(s,e,.42),e,13,9)
    stroke(c,e,mix(e,w,.28),9,10)
    stroke(c,mix(e,w,.28),w,10,5)
    if not planted:
        stroke(c,w,mix(e,w,1.17),6,7)
        stroke(c,mix(e,w,1.17),mix(e,w,1.34),7,4)
    stroke(dark if far else mint,mix(e,w,.83),mix(e,w,.89),6)
    if not far: stroke(light,add(s,-4,-3),add(mix(s,e,.49),-4,-3),3,1)

def leg(h,k,a,far=False,angle=0):
    c=shade if far else tan
    stroke(c,h,k,22,12)
    stroke(c,k,mix(k,a,.34),11,14)
    stroke(c,mix(k,a,.34),a,14,7)
    stroke(ink if far else navy,h,mix(h,k,.62),25,18)
    stroke(blue if not far else navy,mix(h,k,.57),mix(h,k,.62),18)
    stroke(cream,mix(k,a,.84),a,9,8)
    def p(x,y):return add(a,-x,y) if angle is None else point(point(a,x,angle),y,angle+pi/2)
    stroke(ink,p(4,4),p(-26,10),10,7)
    stroke(cream,p(12,16),p(-31,16),3)
    stroke(mint,p(-5,2),p(-14,7),2)

def shirt(h,s,front=False):
    # Taper from rib cage through waist, widening again at the pelvis.
    angle=atan2(h[1]-s[1],h[0]-s[0])
    def panel(color,profile):
        poly(color,*(point(point(s,x,angle),y,angle+pi/2) for x,y in profile))
    if front:
        panel(dark,[(-14,-34),(-16,34),(18,38),(71,26),(98,31),
                    (98,-31),(71,-26),(18,-38)])
        panel(teal,[(-14,-28),(-14,28),(24,32),(78,21),(90,24),
                    (90,-24),(78,-21),(24,-32)])
        stroke(navy,add(h,-18,-6),add(h,18,-6),16)
        stroke(mint,add(s,-27,22),add(s,27,22),3)
    else:
        dot(teal,s,24)
        panel(dark,[(-14,-20),(6,-28),(32,-30),(70,-22),(99,-25),
                    (98,25),(62,25),(34,34),(10,34),(-15,24),(-24,7)])
        panel(teal,[(-14,-19),(6,-27),(32,-29),(70,-21),(91,-24),
                    (85,13),(61,17),(32,27),(9,29),(-14,22),(-22,5)])
        panel(mint,[(17,-28),(24,-29),(34,33),(27,34)])
        panel(navy,[(83,-24),(98,-25),(99,25),(85,25)])

def side(push,u):
    if push:
        a=(485,318)
        t=-pi+.34-.23*u
        k=point(a,SHIN,t)
        h=point(k,THIGH,t)
        s=point(h,TORSO,t)
        w=(222,345)
        e=elbow(s,w)
    else:
        a=(340,336)
        k=point(a,SHIN,-1.61-.49*u)
        h=point(k,THIGH,-1.52+1.49*u)
        t=-1.61-.64*u
        s=point(h,TORSO,t)
        e=point(s,UPPER,1.72+1.3*u)
        w=point(e,LOWER,1.95+1.29*u)
    for far in (True,False):
        def shift(p):return add(p,-17,-6) if far else p
        leg(shift(h),shift(k),shift(a),far,-1.08 if push else 0)
        if not far:
            shirt(h,s)
            face(s,t)
        arm(shift(s),shift(e),shift(w),far,push)
        if push: stroke(shade if far else tan,shift(w),shift(add(w,-28,5)),7,5)

def jack(t):
    phase=(2*t)%1
    f=min(1,max(0,(phase-.22)/.78))
    spread=(1-cos(pi*f))/2
    if t>=.5: spread=1-spread
    lift=66*f*(1-f)
    bend=sin(pi*min(1,phase/.22))
    gap=3+78*spread
    # Project knee flexion toward the camera on landing.
    height=sqrt((THIGH+SHIN)**2-gap**2)-10*bend
    h=(320,336-height-lift)
    s=add(h,0,-TORSO)
    for i in (-1,1):
        hip=add(h,i*18,0)
        a=add(hip,i*gap,height)
        leg(hip,add(mix(hip,a,THIGH/(THIGH+SHIN)),i*6*bend,0),a,False,0 if i<0 else None)
    shirt(h,s,True)
    face(s,-pi/2,True)
    for i in (-1,1):
        start=add(s,i*34,0)
        angle=pi/2-i*(.22+3.04*spread)
        e=point(start,UPPER,angle)
        arm(start,e,point(e,LOWER,angle-i*.08))

scale,origin=1,(0,0)
bg=Image.new('RGB',(1920,1200),'#faf4e5')
d=ImageDraw.Draw(bg)
landscape()
if __name__ == "__main__":
    for name,frames in [('push-ups',108),('squats',108),('jumping-jacks',120)]:
        with Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','960x600',
                    '-r','30','-i','-','-c:v','libx264','-crf','17','-pix_fmt','yuv420p',
                    '-movflags','+faststart',name+'.mp4'],stdin=PIPE) as proc:
            for i in range(frames):
                img=bg.copy()
                d=ImageDraw.Draw(img)
                scale,origin=1,(0,0)
                if name=='jumping-jacks':
                    scale,origin=.745,(81.6,90.5)
                    jack((i*3/frames)%1)
                else:
                    if name=="squats": scale,origin=.86,(44.8,49.7)
                    side(name=='push-ups',(1-cos(2*pi*i/frames))/2)
                if i in (0,20,54): img.resize((320,200)).save('/tmp/'+name+str(i)+'.png')
                proc.stdin.write(img.resize((960,600),Image.Resampling.LANCZOS).tobytes())
        if proc.returncode: raise SystemExit(proc.returncode)
