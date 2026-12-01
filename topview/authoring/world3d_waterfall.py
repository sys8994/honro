"""Bake the authored cataract, its rock grotto and the ritual-controlled opening."""
from math import hypot

from shapely.geometry import LineString


def bake_falls(map_data, sx, sy, level_height, water_drop, collision, cliff):
    falls = []
    cut = []
    for fall in map_data['relief']['falls']:
        if 'toe' not in fall:
            continue
        lip, toe = fall['lip'], fall['toe']
        cut.append(LineString(lip).buffer(.12))
        a, b = lip
        dx, dy = (b[0]-a[0])/sx, (b[1]-a[1])/sy
        width = hypot(dx,dy)
        opening = fall['windowWidth']/width
        middle=fall['windowCenter']
        left,right=middle-opening/2,middle+opening/2
        base, crown = fall['windowBase'], fall['windowTop']
        high, low = (n*level_height for n in fall['levels'])
        target = map_data['anchors'][fall['target']]
        tx = target['x']*map_data['tileWidth']/sx
        ty = target['y']*map_data['tileHeight']/sy
        ox,oy=(toe[0][0]-a[0]),(toe[0][1]-a[1])

        def at(t, z, slide=0):
            return a[0]+(b[0]-a[0])*t+ox*slide,z,a[1]+(b[1]-a[1])*t+oy*slide

        def wall(a,b,c,d):
            cliff('cliff',a,b,c,d)
            collision.atlas_quad('cliff',(a,b,c,d))

        def rock_panel(t0,t1,z0,z1):
            wall(at(t0,z0),at(t1,z0),at(t1,z1),at(t0,z1))

        # The stone socket is wider than the split water. It slopes back
        # behind the curtain, leaving room at both sides of the binding.
        rock_left,rock_right=max(.03,left-.055),min(.97,right+.11)
        for l,r in ((0,rock_left),(rock_right,1)):
            rock_panel(l,r,low,high)
        rock_panel(rock_left,rock_right,low,base)
        rock_panel(rock_left,rock_right,crown,high)
        # The shaft is closed by stone around its floor, ceiling, sides and back.
        depth = -1.7
        for z in (base,crown):
            wall(at(rock_left,z),at(rock_right,z),at(rock_right,z,depth),at(rock_left,z,depth))
        for t in (rock_left,rock_right):
            wall(at(t,base),at(t,base,depth),at(t,crown,depth),at(t,crown))
        wall(at(rock_left,base,depth),at(rock_right,base,depth),at(rock_right,crown,depth),at(rock_left,crown,depth))

        curtain, window = [], []
        top, bottom = high-water_drop, low-water_drop
        def water_panel(t0,t1,z0,z1,points,id):
            def point(t,z):
                return at(t,z,(top-z)/(top-bottom))
            q = point(t0,z0),point(t1,z0),point(t1,z1),point(t0,z1)
            collision.atlas_quad('water',q,id)
            draw_panel(q,points)

        def draw_panel(q,points):
            points.extend(round(value,5) for i in (0,1,2,0,2,3)
                          for value in (q[i][0]/sx,q[i][1],q[i][2]/sy))
        for l,r in ((0,left),(right,1)):
            water_panel(l,r,bottom,top,curtain,'waterfall-veil')
        water_panel(left,right,bottom,base,curtain,'waterfall-veil')
        water_panel(left,right,crown,top,curtain,'waterfall-veil')
        water_panel(left,right,base,crown,window,'waterfall-window')
        # The near ends extend across the wet granite shoulders to the
        # horizontal stream at each elevation.
        surface=[]
        draw_panel((at(0,top,0),at(1,top,0),at(.84,top,-.52),at(.14,top,-.52)),surface)
        draw_panel((at(0,bottom,1),at(1,bottom,1),at(.96,bottom,1.78),at(.08,bottom,1.78)),surface)
        falls.append(dict(curtain=curtain,window=window,
                          surface=surface,target=dict(x=tx,y=ty,z=fall['targetLevel']*level_height)))
    return falls, cut
