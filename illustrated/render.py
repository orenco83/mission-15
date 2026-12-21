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
def joint(a,b,length,sign):
    mid=mix(a,b,.5)
    return point(mid,sqrt(max(0,length**2-hypot(a[0]-mid[0],a[1]-mid[1])**2)),
                 atan2(b[1]-a[1],b[0]-a[0])+sign*pi/2)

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

def face(s,t,front=False):
    h=point(s,39,t)
    def p(x,y): return point(point(h,x,t+pi/2),-y,t)
    stroke(shade,s,p(3,10),10)
    stroke(tan,p(0,-5),p(0,8),17,14)
    if not front: poly(tan,p(-14,-3),p(-21,9),p(-10,10))
    for x in ([-7,7] if front else [-12]):
        stroke(ink,p(x-2,0),p(x+2,0),1)
        dot(ink,p(x,4),1.3)
    stroke(shade,p(-4 if front else -13,14),p(3 if front else -8,14),.9)
    for x,y,r in [(-12,-13,8),(-5,-18,9),(5,-17,9),(13,-11,8),(15,-4,5)]:
        dot(ink,p(x,y),r)
    if not front:
        stroke(ink,p(9,-9),p(14,8),7,5)
        dot(light,p(4,6),4)
    stroke(navy,p(-12,-16),p(-6,-20),1.6)

def arm(s,e,w,far=False,planted=False):
    c=shade if far else tan
    stroke(c,s,e,13,9)
    stroke(c,e,mix(e,w,.28),9,10)
    stroke(c,mix(e,w,.28),w,10,5)
    if not planted: stroke(c,w,mix(e,w,1.2),6,5)
    stroke(dark if far else mint,mix(e,w,.83),mix(e,w,.89),6)
    if not far: stroke(light,add(s,-4,-3),add(mix(s,e,.49),-4,-3),3,1)

def leg(h,k,a,far=False,angle=0):
    c=shade if far else tan
    stroke(c,h,k,19,12)
    stroke(c,k,mix(k,a,.34),11,14)
    stroke(c,mix(k,a,.34),a,14,7)
    stroke(ink if far else navy,h,mix(h,k,.69),24,18)
    stroke(blue if not far else navy,mix(h,k,.57),mix(h,k,.62),19)
    stroke(cream,mix(k,a,.84),a,9,8)
    def p(x,y):return add(a,-x,y) if angle is None else point(point(a,x,angle),y,angle+pi/2)
    stroke(ink,p(4,4),p(-26,10),10,7)
    stroke(cream,p(12,16),p(-31,16),3)
    stroke(mint,p(-5,2),p(-14,7),2)

def shirt(h,s,r):
    stroke(dark,h,s,r-3,r+4)
    stroke(teal,add(h,-4,-3),add(s,-4,-2),r-4,r)
    stroke(navy,h,mix(h,s,.08),r)
    stroke(mint,mix(h,s,.84),mix(h,s,.89),r+1)

def side(push,u):
    if push:
        a=(485,317)
        t=-2.74-.23*u
        s=point(a,318,t)
        h=mix(a,s,.585)
        k=mix(a,h,.48)
        w=(207,345)
        e=joint(s,w,78,-1)
    else:
        a=(340,336)
        k=point(a,87,-1.61-.43*u)
        h=point(k,87,-1.52+1.49*u)
        t=-1.61-.69*u
        s=point(h,100,t)
        e=point(s,73,1.72+1.3*u)
        w=point(e,70,1.95+1.29*u)
    for far in (True,False):
        def shift(p):return add(p,-17,-6) if far else p
        leg(shift(h),shift(k),shift(a),far,-1.08 if push else 0)
        if not far:
            shirt(h,s,24)
            face(s,t)
        arm(shift(s),shift(e),shift(w),far,push)
        if push: stroke(shade if far else tan,shift(w),shift((180,350)),7,5)

def jack(t):
    # Two ballistic flights, with knees flexing at touchdown and takeoff.
    phase=(2*t)%1
    f=min(1,max(0,(phase-.22)/.78))
    spread=(1-cos(pi*f))/2
    if t>=.5: spread=1-spread
    lift=66*f*(1-f)
    bend=sin(pi*min(1,phase/.22))
    h=(320,169+15*spread+11*bend-lift)
    s=add(h,0,-98)
    for i in (-1,1):
        a=(320+i*(19+78*spread),336-lift)
        hip=add(h,i*18,0)
        leg(hip,add(mix(hip,a,.5),i*(4+9*bend),0),a,False,0 if i<0 else None)
    shirt(h,s,32)
    face(s,-pi/2,True)
    for i in (-1,1):
        start=add(s,i*33,0)
        angle=pi/2-i*(.18+3.02*spread)
        e=point(start,73,angle)
        arm(start,e,point(e,72,angle-i*.12))

scale,origin=1,(0,0)
bg=Image.new('RGB',(1920,1200),'#faf4e5')
d=ImageDraw.Draw(bg)
landscape()
for name,frames in [('push-ups',108),('squats',108),('jumping-jacks',120)]:
    with Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','960x600',
                '-r','30','-i','-','-c:v','libx264','-crf','17','-pix_fmt','yuv420p',
                '-movflags','+faststart',name+'.mp4'],stdin=PIPE) as proc:
        for i in range(frames):
            img=bg.copy()
            d=ImageDraw.Draw(img)
            scale,origin=1,(0,0)
            if name=='jumping-jacks':
                scale,origin=.72,(89.6,99)
                jack((i*3/frames)%1)
            else:
                if name=="squats": scale,origin=.92,(25.6,28.4)
                side(name=='push-ups',(1-cos(2*pi*i/frames))/2)
            if i in (0,20,54): img.resize((320,200)).save('/tmp/'+name+str(i)+'.png')
            proc.stdin.write(img.resize((960,600),Image.Resampling.LANCZOS).tobytes())
    if proc.returncode: raise SystemExit(proc.returncode)
