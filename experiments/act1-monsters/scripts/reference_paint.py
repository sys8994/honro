"""Transfer the large values of registered sprites onto a solid Blender mesh.

Surfaces keep the authored geometry, anchor and skin weights. Each accepted
2D facing contributes only where the rest surface faces its camera.
"""
from array import array
from math import atan2, cos, sin, pi, sqrt
from pathlib import Path

import bpy


def view(row):
    angle=row*pi/4
    yaw=atan2(2*cos(angle)-sin(angle),2*cos(angle)+sin(angle))
    def transform(p):
        return (p[0]*cos(yaw)-p[1]*sin(yaw),
                -p[0]*sin(yaw)-p[1]*cos(yaw),
                p[2])
    def plane(p):
        x,y,z=transform(p)
        return (x-y)/sqrt(2),z*sqrt(.75)-(x+y)*sqrt(.125)
    def facing(normal):
        x,y,z=transform(normal)
        return max(0,(x+y)*sqrt(.375)+z*.5)
    return plane,facing


def image_pixels(path):
    image=bpy.data.images.load(str(path),check_existing=False)
    w,h=image.size
    rgba=array('f',[0])*(4*w*h)
    image.pixels.foreach_get(rgba)
    bpy.data.images.remove(image)
    return w,h,rgba


def region(pixels,w,h,x,y,cw,ch):
    candidates=[(u,v) for v in range(y,y+ch) for u in range(x,x+cw) if pixels[((h-1-v)*w+u)*4+3]>.44]
    if not candidates:
        raise ValueError('Empty authored facing')
    x0=min(u for u,_ in candidates);x1=max(u for u,_ in candidates)
    y0=min(v for _,v in candidates);y1=max(v for _,v in candidates)
    return x0,y0,x1,y1


def targets(root,kind):
    root=Path(root)
    if (root/'actors'/('turns-'+kind+'.webp')).is_file():
        return root/'actors'/('turns-'+kind+'.webp'),[(0,192*j,216,192,False) for j in range(5)]
    if (root/'actors'/('bearing-'+kind+'.webp')).is_file():
        return root/'actors'/('bearing-'+kind+'.webp'),[(192*j,0,192,196,j in (1,2,3)) for j in range(5)]
    for file in (root/'actors'/(kind+'.webp'),root/'props'/(kind+'.webp')):
        if file.is_file():return file,None
    return None,None


def paint(obj,kind,root,scale):
    source,tiles=targets(root,kind)
    if source is None:
        return
    w,h,rgba=image_pixels(source)
    tiles=tiles or [(0,0,w,h,False)]
    coords=[tuple(v.co[i]*scale[i] for i in range(3)) for v in obj.data.vertices]
    directions=[]
    for j,(x,y,cw,ch,flip) in enumerate(tiles):
        left,top,right,bottom=region(rgba,w,h,x,y,cw,ch)
        plane,facing=view(j)
        points=[plane(p) for p in coords]
        a=min(p[0] for p in points);b=max(p[0] for p in points)
        c=min(p[1] for p in points);d=max(p[1] for p in points)
        directions.append((left,top,right,bottom,flip,points,a,b,c,d,facing))
    pigment=obj.data.color_attributes['Pigment']
    for v in obj.data.vertices:
        normal=tuple(v.normal[i]/scale[i] for i in range(3))
        acc=[0.0]*3
        total=0.0
        for left,top,right,bottom,flip,points,a,b,c,d,facing in directions:
            x,y=points[v.index]
            tx=(x-a)/max(.001,b-a)
            if flip:tx=1-tx
            u=round(left+(right-left)*tx)
            r=round(bottom-(bottom-top)*(y-c)/max(.001,d-c))
            weight=facing(normal)**2
            if weight<.015 and len(directions)>1:
                continue
            if len(directions)==1:weight=max(weight,.25)
            for dy,dx in [(0,0),(-2,0),(2,0),(0,-2),(0,2)]:
                ax=max(left,min(right,u+dx));ay=max(top,min(bottom,r+dy))
                i=((h-1-ay)*w+ax)*4
                alpha=rgba[i+3]
                if alpha<.44:continue
                strength=weight*alpha*(2 if not dx and not dy else 1)
                total+=strength
                for channel in range(3):acc[channel]+=rgba[i+channel]*strength
        if total:
            original=pigment.data[v.index].color
            ratio=.76*min(1,total/1.9)
            pigment.data[v.index].color=(*[max(0,min(1,original[k]*(1-ratio)+(acc[k]/total)*ratio)) for k in range(3)],1)
