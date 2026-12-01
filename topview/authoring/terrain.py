"""Compile projected Tiled object layers into shared art, navigation and gameplay geometry."""
import json
import math
from pathlib import Path
from shapely import affinity, set_precision
from shapely.geometry import Point, Polygon, LineString, box, GeometryCollection
from shapely.ops import unary_union

TV = Path(__file__).resolve().parents[1]
SOURCE = TV / 'editable/terrain'
TW, TH, CELL = 64, 44, 180
RISE = 52  # 1.5 m × 40 px/m × cos(30°)
EMPTY = GeometryCollection()


def props(item):
    return {p['name']: p['value'] for p in item.get('properties', [])}


def parts(geom, kind):
    if geom.is_empty:
        return []
    if geom.geom_type == kind:
        return [geom]
    return [p for child in getattr(geom, 'geoms', []) for p in parts(child, kind)]


def points(line):
    return [[round(x, 4), round(y, 4)] for x, y in line.coords]


def rings(geom):
    return [[points(r)[:-1] for r in [p.exterior, *p.interiors]] for p in parts(geom, 'Polygon') if p.area > .0001]


def check(condition, name, reason):
    if not condition:
        raise ValueError(f'{name}: {reason}')


def shape(obj):
    check(not obj.get('rotation',0),obj['name'],'rotated geometry requires editing its actual vertices')
    x, y = obj['x'], obj['y']
    if obj.get('point'):
        geom = Point(x, y)
    elif 'polygon' in obj or 'polyline' in obj:
        coords = [(x+v['x'], y+v['y']) for v in obj.get('polygon', obj.get('polyline', []))]
        geom = (Polygon if 'polygon' in obj else LineString)(coords)
    else:
        geom = box(x, y, x+obj['width'], y+obj['height'])
    check(geom.is_valid and not geom.is_empty, obj['name'], 'invalid Tiled shape')
    return geom


def load_map(tmj, registry):
    cfg = props(tmj)
    ground_atlas = cfg.get('world3dGroundAtlas', False)
    rise = 0 if ground_atlas else RISE
    nx, ny = tmj['width'], tmj['height']
    check(tmj['orientation']=='orthogonal' and (tmj['tilewidth'],tmj['tileheight'])==(TW,TH), 'map', 'use projected atlas coordinates')
    bounds = box(0, 0, nx*TW, ny*TH)
    if ground_atlas:
        bounds = set_precision(bounds,1e-6)
    rows = {}
    known = {'Elevation','Material','Connector','Waterfall','Doodad','Zone','Anchor','Actor','Spawn','Trail','Escort'}
    names = set()
    for layer in tmj['layers']:
        if layer['type']=='imagelayer':
            continue  # Tiled-only tracing/reference plate.
        check(layer['type']=='objectgroup' and layer['name'] in known, layer['name'], 'unknown authoring layer')
        group = rows.setdefault(layer['name'], [])
        for obj in layer['objects']:
            name = obj['name']
            check(name and (layer['name'],name) not in names, name, 'missing/duplicate name')
            names.add((layer['name'],name))
            geom=shape(obj)
            group.append((name,set_precision(geom,1e-6) if ground_atlas else geom,props(obj)))
    # A nested terrace may override its parent. Intersecting siblings are ambiguous.
    levels = {0: bounds}
    for name, poly, p in rows.get('Elevation', []):
        z = p['level']
        check(type(z) is int and -1 <= z <= 16 and poly.geom_type=='Polygon',name,'invalid elevation')
        poly = poly.intersection(bounds)
        check(not poly.is_empty,name,'outside field')
        for other, area in levels.items():
            overlap = area.intersection(poly)
            check(other==0 or overlap.area<.01 or area.buffer(.001).covers(poly),name,'overlapping terrace boundaries')
        levels = {k: area.difference(poly) for k,area in levels.items()}
        levels[z] = levels.get(z, EMPTY).union(poly)
    if ground_atlas:
        # Boolean operations can leave line remnants and microscopic slivers
        # at intersecting Tiled vertices. They have no traversable surface.
        levels = {z: unary_union(parts(area,'Polygon')) if area.geom_type=='GeometryCollection' else area
                  for z,area in levels.items()}
        if cfg['stage']>=4:
            for z,area in list(levels.items()):
                small = [p for p in parts(area,'Polygon') if p.area<.01]
                if not small:
                    continue
                levels[z]=area.difference(unary_union(small))
                for gap in small:
                    adjacent=[(gap.boundary.intersection(p.boundary).length,k)
                              for k,p in levels.items() if k!=z and not p.is_empty]
                    if adjacent:
                        length,k=max(adjacent)
                        if length>0:
                            levels[k]=levels[k].union(gap)
    def level(pt):
        return next((z for z,geo in reversed(list(levels.items())) if geo.covers(pt)),None)
    mats = {}
    for name, geo, p in rows.get('Material',[]):
        mat=p['surface']
        check(mat in ('grass','rock','dirt','path','water') and geo.geom_type=='Polygon',name,'unknown material or shape')
        check(all(geo.intersection(prior).area < .01 for k,prior in mats.items() if k!=mat),name,'conflicting materials')
        surface=geo.intersection(bounds)
        if mat=='water':
            check(p.get('level') in levels and surface.difference(levels[p['level']]).area<.1,name,'water crosses elevation without a fall')
        mats[mat]=mats.get(mat,EMPTY).union(surface)
    water=mats.get('water',EMPTY)
    void=levels.get(-1,EMPTY)
    check(water.intersection(void).area < .01,'water','water over void')
    faces=[]; barriers=[]; edges=[]
    for high,upper in levels.items():
        for low,lower in levels.items():
            if high<=low:continue
            for path in parts(upper.boundary.intersection(lower.boundary),'LineString'):
                for a,b in zip(path.coords,list(path.coords)[1:]):
                    dx,dy=b[0]-a[0],b[1]-a[1]; length=math.hypot(dx,dy)
                    if length<.001:continue
                    edge=LineString([a,b]);mid=edge.interpolate(.5,normalized=True)
                    north=upper.covers(Point(mid.x+dy/length*.01,mid.y-dx/length*.01))
                    if not north:a,b=b,a;dx,dy=-dx,-dy
                    h=rise*(high-low)
                    front=dx>0
                    wall=Polygon([a,b,(b[0],b[1]+h),(a[0],a[1]+h)]).intersection(lower) if front and h else EMPTY
                    faces.append((high,low,a,b,wall))
                    barriers.append(edge.buffer(1.5).union(wall));edges.append((high,low,edge))
    barriers=unary_union(barriers)
    blocked=water.union(void).union(barriers)
    decks=[];joins=[];corridors=[];cuts=[]
    for name,line,p in rows.get('Connector',[]):
        k=p['kind'];width=p['width'];check(k in ('bridge','pier','stairs','ramp') and line.geom_type=='LineString' and len(line.coords)==2 and 20<=width<=180,name,'connector geometry')
        a,b=line.coords; la,lb=level(Point(a)),level(Point(b))
        check(la is not None and la>=0 and lb is not None and (k=='pier' or lb>=0),name,'missing landing')
        dx,dy=b[0]-a[0],b[1]-a[1];length=line.length
        check(length>width*.65,name,'connector too short')
        tx,ty=dx/length,dy/length;det=tx*tx*.5+ty*ty*2
        ox,oy=-ty/det*width,tx*.25/det*width
        deck=Polygon([(a[0]-ox,a[1]-oy),(b[0]-ox,b[1]-oy),(b[0]+ox,b[1]+oy),(a[0]+ox,a[1]+oy)])
        for (x,y),z in ([(a,la)] if k=='pier' else [(a,la),(b,lb)]):
            landing=LineString([(x-ox,y-oy),(x+ox,y+oy)])
            check(levels[z].covers(landing) and landing.disjoint(blocked),name,'unsupported landing width')
        check(all(deck.intersection(old).area<.01 for old in corridors),name,'connector overlap')
        crossings=[(hi,lo,e) for hi,lo,e in edges if line.crosses(e)]
        touched=[(hi,lo,e) for hi,lo,e in edges if deck.intersects(e)]
        if k in ('bridge','pier'):
            check(all((hi<=la if ground_atlas else hi==la and lo==-1) for hi,lo,e in touched),name,'bridge side clips unrelated cliff')
            channel=water.union(void)
            if k=='pier':
                tip=LineString([(b[0]-ox,b[1]-oy),(b[0]+ox,b[1]+oy)])
                check(channel.covers(tip) and len(parts(line.intersection(channel),'LineString'))==1,name,'pier must end in a single open channel')
            else:
                check(la==lb,name,'bridge landings at different heights')
            check(line.intersection(channel).length>width/2,name,'deck does not span a channel')
            skin=p.get('skin')
            if skin:
                marks=json.loads((TV/'editable/structure-landmarks.json').read_text()).get(skin+'/deck')
                spec=registry.get(skin)
                broken_store=ground_atlas and k=='pier' and skin=='broken_pier'
                check(broken_store or (k=='bridge' or ground_atlas and k=='pier') and marks and spec and spec['type']=='bridge',name,'unknown bridge skin')
                if not ground_atlas:
                    mx,my=(a[0]+b[0])/2,(a[1]+b[1])/2
                    raw=[(mx+x-spec['width']/2,my+y-spec['height']/2) for x,y in marks]
                    check(all(math.dist(q,r)<.02 for q,r in zip([a,b],raw)) and abs(abs((raw[3][0]-raw[2][0])*ty-(raw[3][1]-raw[2][1])*tx)-width)<.02,name,'painted deck does not fit its span')
            decks.append(dict(skin=skin,id=name,start=a,end=b,width=width,offset=[ox,oy],footprint=rings(deck),broken=k=='pier',dimetric=True,**({'level':la} if ground_atlas else {})))
        else:
            check(abs(la-lb)==1 and len(crossings)==1 and not deck.intersects(water.union(void)),name,'stairs/ramp must join one adjacent level')
            banks=sorted((la,lb))
            for hi,lo,edge in touched:
                check((lo,hi)==tuple(banks),name,'connector side clips unrelated cliff')
            # A spur or a second island of the same tier can clip the side too.
            for z in banks:
                check(len(parts(deck.intersection(levels[z]),'Polygon'))==1,name,'connector crosses a second terrace')
            for hi,lo,a0,b0,wall in faces:
                if (lo,hi)!=tuple(banks):
                    check(deck.intersection(wall).area<.001,name,'connector cuts adjacent cliff face')
            rec=dict(id=name,kind=k,footprint=rings(deck),axis=[a,b],width=width,levels=[la,lb])
            finish=p.get('finish')
            if finish:
                check(ground_atlas and (finish=='stone-stair' if k=='stairs' else finish in ('natural','bedrock','timber')),
                      name,'invalid 3D connector finish')
                rec['finish']=finish
            joins.append(rec)
        corridors.append(deck);cuts.append(deck)
    open_area=unary_union(cuts)
    blocked=blocked.difference(open_area)
    waterfalls=[]
    for name,line,p in rows.get('Waterfall',[]):
        check(line.geom_type=='LineString' and len(line.coords)==2,name,'lip must be a line')
        a,b=line.coords
        if a[0]>b[0]:a,b=b,a
        check(b[0]-a[0]>=12,name,'lip needs visible frontage')
        seg=line.interpolate(.5,normalized=True)
        hosting=[(hi,lo,e) for hi,lo,e in edges if e.distance(seg)<1]
        check(hosting,name,'lip is not on a cliff')
        hi,lo,_=hosting[0]; lip=unary_union([e for h,l,e in edges if (h,l)==(hi,lo)])
        check(line.difference(lip.buffer(1)).length<.1 and lo>=0,name,'lip orientation or tier mismatch')
        if ground_atlas:
            dx,dy=p['toeOffsetX'],p['toeOffsetY']
            toe=affinity.translate(line,xoff=dx,yoff=dy)
            up=affinity.translate(line,xoff=-dx*.045,yoff=-dy*.045)
            down=affinity.translate(toe,xoff=dx*.045,yoff=dy*.045)
            check(hi>lo and math.hypot(dx,dy)>1,name,'water must descend to a separate toe')
            check(levels[hi].intersection(water).buffer(.001).covers(up) and
                  levels[lo].intersection(water).buffer(.001).covers(down),name,'dry gap at lip or toe')
            window=p['windowWidth']; base=p['windowBase']; top=p['windowTop']
            middle=p.get('windowCenter',.5)
            check(p.get('socket')=='grotto' and p.get('target') and p.get('opening') and
                  0<window<line.length and .12<middle<.88 and lo*1.5<base<top<hi*1.5,name,'invalid grotto aperture')
            waterfalls.append(dict(id=name,lip=[a,b],toe=list(toe.coords),levels=[hi,lo],
                height=(hi-lo)*1.5,opening=p['opening'],socket=p['socket'],target=p['target'],
                windowWidth=window,windowBase=base,windowTop=top,windowCenter=middle,targetLevel=p['targetLevel']))
            continue
        drop=(hi-lo)*rise
        # Both contacts must be wet across their full length. Interior probes
        # below also establish which side of the rim the water flows from.
        for z,contact in ((hi,line),(lo,affinity.translate(line,yoff=drop))):
            wet=levels[z].intersection(water)
            check(wet.buffer(.00001).covers(contact),name,'dry gap across waterfall socket')
        for t in (.03,.25,.5,.75,.97):
            q=line.interpolate(t,normalized=True)
            for z,dy in ((hi,-3),(lo,drop+3)):
                probe=Point(q.x,q.y+dy)
                check(level(probe)==z and water.covers(probe),name,'unconnected upstream or plunge pool')
        socket=p.get('socket','open')
        check(socket in ('open','grotto'),name,'unknown host socket')
        waterfalls.append(dict(id=name,lip=[a,b],height=drop,opening=p.get('opening',''),socket=socket,target=p.get('target',''),levels=[hi,lo]))
    # A raised stream can release only across a registered lip. Endpoints
    # against the outer frame represent water entering from the next region.
    spill=unary_union([LineString(f['lip']).buffer(1,cap_style=1) for f in waterfalls])
    for name,geo,p in rows.get('Material',[]):
        if p['surface']!='water' or p['level']<=0:continue
        rim=unary_union([edge for hi,lo,edge in edges if hi==p['level']])
        check(geo.boundary.intersection(rim).difference(spill).length<1,name,'unregistered spill on cliff edge')
    zones={name:(geo,p) for name,geo,p in rows.get('Zone',[])}
    check(zones and all(p.get('story') for geo,p in zones.values()),'zones','missing narrative purpose')
    solids=[];objects=[]
    for name,pt,p in rows.get('Doodad',[]):
        asset=p['asset'];spec=registry.get(asset);check(spec and spec['type']!='bridge' and pt.geom_type=='Point',name,'place ground doodads as points and bridge skins on connectors')
        scale=p.get('scale',1);check(.55<=scale<=1.6,name,'invalid scale')
        z=level(pt);zone=p.get('zone')
        check(zone in zones and zones[zone][0].covers(pt),name,'outside narrative zone')
        foot=affinity.scale(Point(0,0).buffer(1),spec['rx']*scale,spec['ry']*scale,origin=(0,0))
        foot=affinity.translate(foot,pt.x,pt.y)
        if spec.get('base'):
            foot=Polygon([(pt.x+x*scale,pt.y+y*scale) for x,y in spec['base']])
        if ground_atlas and cfg['stage']>=4 and asset=='palisade':
            x,y=pt.x,pt.y
            foot=box(x-69.8*scale,y-12.2*scale,x+69.8*scale,y+12.2*scale)
        if spec.get('piers'):
            foot=unary_union([affinity.scale(Point(pt.x+dx*scale,pt.y+dy*scale).buffer(1),rx*scale,ry*scale)
                              for dx,dy,rx,ry in spec['piers']])
        check(z is not None and z>=0 and levels[z].covers(foot),name,'unsupported footprint / height boundary')
        check(not foot.intersects(blocked.union(open_area)),name,'footprint on water, face, void or connector')
        check('grass' in spec['surfaces'] or unary_union(list(mats.values())).covers(foot),name,'forbidden base material')
        check(all(mat in spec['surfaces'] or not geo.intersects(foot) for mat,geo in mats.items()),name,'forbidden material')
        if spec['type']=='cliff':
            check(any(h==z and h-l>=spec['minDrop'] and e.distance(pt)<=spec['rimDistance'] and e.interpolate(e.project(pt)).y>=pt.y for h,l,e in edges),name,'wrong cliff socket height/direction')
        check(not any(foot.intersection(old).area>.1 for old in solids),name,'overlapping footprints')
        solids.append(foot)
        rec=dict(id=name,asset=spec.get('art',asset),x=pt.x/TW,y=pt.y/TH,width=round(spec['width']*scale,2),height=round(spec['height']*scale,2),anchor=spec['anchor'],radius=spec['rx']*scale/TW,blocksMovement=spec['movement'],blocksProjectile=spec['projectile'])
        if ground_atlas and 'act1Model' in spec:
            rec['act1Model']={**spec['act1Model'],'scale':scale}
        if spec.get('base') or ground_atlas and cfg['stage']>=4 and asset=='palisade' or (not spec.get('piers') and abs(spec['ry']-spec['rx']*TH/TW)>.005):
            rec['foundation']=rings(foot)[0][0]
        if spec.get('piers'):rec['foundations']=[row[0] for row in rings(foot)]
        objects.append(rec)
    for deck in decks:
        if not deck['skin']:continue
        (x,y),(u,v)=deck['start'],deck['end'];spec=registry[deck['skin']]
        objects.append(dict(id=deck['id'],asset=deck['skin'],x=(x+u)/(2*TW),y=(y+v)/(2*TH),width=spec['width'],height=spec['height'],anchor=[.5,.5],radius=0,blocksMovement=False,blocksProjectile=False,groundDecoration=True,deck=dict(points=[(x,y),(u,v)],width=deck['width'])))
    walk=bounds.difference(blocked.union(unary_union([f for f,o in zip(solids,objects) if o['blocksMovement']]))).buffer(-8)
    anchors={};placements={}; required=[]
    for name,pt,p in rows.get('Anchor',[]):
        zone=p['zone'];check(zone in zones and zones[zone][0].covers(pt),name,'anchor outside zone')
        use=p.get('use','ground')
        check(use in ('ground','air','target') and bounds.covers(pt),name,'invalid anchor role')
        if use=='ground':required.append((name,pt))
        if use=='target':
            if ground_atlas:
                check(any(f['target']==name and LineString(f['lip']).distance(pt)<128 for f in waterfalls),name,'missing waterfall target socket')
            else:
                check(waterfalls and any(Polygon([*f['lip'],*( (x,y+f['height']) for x,y in reversed(f['lip']))]).covers(pt) for f in waterfalls),name,'missing waterfall target socket')
        anchors[name]=dict(x=pt.x/TW,y=pt.y/TH)
        for unit in p.get('actors','').split():
            check(unit not in placements,name,'duplicate actor');placements[unit]=name
    for f in waterfalls:
        if not f['opening']:continue
        check(f['target'] in anchors,f['id'],'missing ritual target')
        if ground_atlas:continue
        q=anchors[f['target']];(x,y),(u,v)=f['lip']
        check(abs(q['x']*TW-(x+u)/2)<=12 and abs(q['y']*TH-(y+v)/2-f['height']*.56)<=18,f['id'],'target outside ritual aperture')
    actor_sites={};spawn_sites={};formations={}
    for layer,sites in [('Actor',actor_sites),('Spawn',spawn_sites)]:
        for name,pt,p in rows.get(layer,[]):
            check(pt.geom_type=='Point' and p.get('zone') in zones and zones[p['zone']][0].covers(pt),name,'invalid staging zone')
            check(p.get('use') in ('ground','air') and p.get('role'),name,'missing staging role')
            r=p['radius']
            check(0<r<=120,name,'invalid staging radius')
            body=affinity.scale(Point(0,0).buffer(1),r*TW/CELL,r*TH/CELL,origin=(0,0))
            body=affinity.translate(body,pt.x,pt.y)
            air=p['use']=='air'
            check(bounds.covers(body) and (air or not body.intersects(blocked)),name,'staging footprint on barrier')
            check(not any(body.intersects(f) for f,o in zip(solids,objects) if o['blocksProjectile' if air else 'blocksMovement']),name,'staging footprint on solid doodad')
            if layer=='Spawn' and p.get('formation'):
                formation=formations.setdefault(p['formation'],{})
                index=p['order']
                check(type(index) is int and index>=0 and index not in formation,name,'invalid formation slot')
                formation[index]=[pt.x/TW,pt.y/TH]
            sites[name]=dict(x=pt.x/TW,y=pt.y/TH,role=p['role'],zone=p['zone'])
            if ground_atlas and p.get('kind'):
                check(p.get('level')==level(pt),name,'staging Major level mismatch')
                sites[name].update(kind=p['kind'],level=p['level'])
                if p.get('elite'):
                    sites[name]['elite']=True
    for name,slots in formations.items():
        check(set(slots)==set(range(len(slots))),name,'missing formation slot')
    start=next((p for n,p in required if n=='start'),None)
    check(start is not None,'start','missing ground start')
    region=next((poly for poly in parts(walk,'Polygon') if poly.covers(start)),None)
    for name,pt in required:check(region is not None and region.covers(pt),name,'ground anchor unreachable')
    convoy=[]
    for name,line,p in rows.get('Escort',[]):
        check(region is not None and region.covers(line),name,'escort path obstructed')
        convoy=[dict(x=x/TW*CELL,y=y/TH*CELL) for x,y in line.coords]
    trails=[]
    for name,line,p in rows.get('Trail',[]):
        for segment in parts(line.intersection(bounds).difference(blocked.union(open_area)),'LineString'):
            trails.append(dict(id=name,width=p['width'],points=points(segment)))
    shot_masks=[]
    for prop,geom in [('cliffProjectiles',barriers.difference(open_area)),('waterProjectiles',water.difference(open_area))]:
        check(cfg[prop] in ('pass','block'),prop,'unknown projectile policy')
        if cfg[prop]=='block':shot_masks.append(geom)
    cols,rows_count=math.ceil(nx*TW/96)+2,math.ceil(ny*TH/24)+3
    def material(x,y):
        pt=Point(x,y)
        return next((k for k,v in mats.items() if v.covers(pt)),'grass')
    ground=[material((i%cols+.5+.5*(i//cols%2))*96-50,(i//cols+1)*24-24) for i in range(cols*rows_count)]
    # The whole swept face can survive below an oblique connector even when
    # the connecting slot has removed its entire top edge.
    drawn=[dict(high=hi,low=lo,line=[a,b],face=rings(area.difference(open_area))) for hi,lo,a,b,area in faces]
    return dict(width=nx,height=ny,tileWidth=TW,tileHeight=TH,cell=CELL,meta=dict(stage=cfg['stage'],title=cfg['title'],climate=cfg['climate'],revision=cfg['revision'],source='Tiled/guided-v1'),
        anchors=anchors,placements=placements,actorSites=actor_sites,spawnSites=spawn_sites,convoy=convoy,waveSites={n:[s[i] for i in range(len(s))] for n,s in formations.items()},objects=objects,trails=trails,stairs=[],cliffs=[],decks=decks,
        river=rings(water),blockedWater=rings(blocked),terrain=[material((i%nx+.5)*TW,(i//nx+.5)*TH) for i in range(nx*ny)],
        grid=dict(width=cols,height=rows_count,tileWidth=96,tileHeight=48,offsetX=50,offsetY=24,materials=ground),
        surfaceRegions={k:rings(v) for k,v in mats.items() if k!='water'},blockedShots=rings(unary_union(shot_masks)),relief=dict(rise=rise,openings=rings(open_area),levels={str(k):rings(v) for k,v in levels.items()},void=rings(void),faces=drawn,connectors=joins,falls=waterfalls,waterStyle=cfg.get('waterStyle','ford'),zones={k:p['story'] for k,(g,p) in zones.items()}))
