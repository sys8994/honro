"""Plot pilot contours and sections from compiled CTE triangles and supports."""

import argparse
import json
from pathlib import Path
import subprocess

import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib import font_manager
from matplotlib.collections import LineCollection, PolyCollection
from matplotlib.colors import LinearSegmentedColormap, Normalize
from matplotlib.lines import Line2D
from matplotlib.patches import Rectangle
import numpy as np


ROOT = Path(__file__).resolve().parents[2]
GROUND = LinearSegmentedColormap.from_list('yeonmok', ['#253c36', '#4d6857', '#898363', '#c6ab80'])
INK = '#e5e2d4'
PAPER = '#172426'
WATER = '#518a9a'
ROUTE = '#f4cd82'
TRACE = ['#f4cd82', '#e69f9b', '#b5ddee']

SAMPLE = r'''
import {readFileSync} from 'node:fs';
import {assessMapDraft,mapDraftPacketRevision} from './topview/editor/map-draft.mjs';
import {buildCtePacket} from './topview/src/cte/map.mjs';
import {cteCampaignMap} from './topview/src/cte/campaign-placement.mjs';
const read=file=>JSON.parse(readFileSync(file,'utf8'));
const spec=JSON.parse(readFileSync(0,'utf8'));
const catalog=read('topview/editable/terrain/doodads.json');
const source=read(spec.hmap),recipe=read(spec.plan);
const packet=buildCtePacket(source,catalog,{draft:true});
const assessed=spec.receipt ? null : assessMapDraft(source,recipe,catalog);
const receipt=assessed?.receipt??read(spec.receipt);
const revision=await mapDraftPacketRevision(packet);
if(!receipt.ok||receipt.packetRevision&&receipt.packetRevision!==revision)throw Error('Stale or failed receipt '+spec.id);
const collision=packet.editorCollision,movement=packet.editorMovement;
const anchors=Object.fromEntries(receipt.anchors.filter(a=>a.ok).map(a=>[a.id,[a.x,a.y]]));
const routes=Object.fromEntries(receipt.routes.filter(r=>r.connected).map(r=>[r.id,r.points.map(p=>[p.x,p.y])]));
let convoy;
if(spec.campaign){
  const campaign=cteCampaignMap(packet,read(spec.campaign));
  const {origin:[x,y],cellMeters:m}=packet.cte.grid;
  convoy=campaign.convoy.map(p=>[x+p.x/campaign.cell*m,y+p.y/campaign.cell*m]);
  for(const [id,name] of Object.entries(spec.campaignLabels??{})){
    const native=campaign.anchors[name];
    if(!native)throw Error('Missing campaign label anchor '+name);
    anchors[id]=[x+native.x*m,y+native.y*m];
  }
}
const labelXY=id=>anchors[id]??spec.coordinates?.[id];
const point=p=>typeof p==='string'?labelXY(p):p;
function section(trace){
  const routePoints=id=>{if(!routes[id])throw Error('Missing connected route '+id);return routes[id];};
  let points;
  if(trace.structure){
    const row=source.structures.find(row=>row.id===trace.structure);
    if(!row)throw Error('Missing plotted structure '+trace.structure);
    const {start,end}=row,delta=Math.hypot(end[0]-start[0],end[1]-start[1]);
    const shoulder=(trace.shoulderMeters??1)/delta;
    points=[start.map((p,i)=>p+(p-end[i])*shoulder),start,end,end.map((p,i)=>p+(p-start[i])*shoulder)];
  }else points=trace.convoy?convoy:trace.routes?trace.routes.flatMap(routePoints):trace.points?.map(point);
  if(points.length<2||!points.every(p=>p?.length===2&&p.every(Number.isFinite)))throw Error('Invalid transect '+trace.title);
  const step=source.grid.cellMeters/5,rows=[];
  let along=0;
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],[a,b]=points[i],span=Math.hypot(a-x,b-y);
    if(span<1e-7)continue;
    const n=Math.max(1,Math.ceil(span/step));
    for(let j=rows.length?1:0;j<=n;j++){
      const t=j/n,wx=x+(a-x)*t,wy=y+(b-y)*t;
      const ground=collision.support(wx,wy,Infinity,face=>face.kind==='ground');
      const support=movement.surfaceAt(wx,wy);
      const water=collision.support(wx,wy,Infinity,face=>face.kind==='water'&&face.n.z>1e-5);
      rows.push({s:along+span*t,x:wx,y:wy,ground:ground?.z??null,support:support?.z??null,
        connector:support?.kind!=='ground'?support?.z??null:null,
        wet:water&&ground&&water.z>ground.z+1e-5?water.z:null});
    }
    along+=span;
  }
  const marks=(trace.anchors??[]).map(id=>{
    const xy=labelXY(id);
    if(!xy)throw Error('Missing plotted point '+id);
    const sample=rows.reduce((best,row)=>Math.hypot(row.x-xy[0],row.y-xy[1])<Math.hypot(best.x-xy[0],best.y-xy[1])?row:best);
    return {id,s:sample.s,xy};
  });
  return {...trace,points,rows,marks};
}
const geometry=Object.groupBy(packet.collision.surfaces.filter(g=>g.kind==='ground'||g.kind==='water'),g=>g.kind);
const segments=geometry.water?.flatMap(g=>{
  const triangles=[];
  for(let i=0;i<g.points.length;i+=9){
    const p=g.points.slice(i,i+9),area=(p[3]-p[0])*(p[7]-p[1])-(p[4]-p[1])*(p[6]-p[0]);
    if(Math.abs(area)>1e-6)triangles.push(...p);
  }
  return triangles;
})??[];
process.stdout.write(JSON.stringify({anchors,routes,structures:source.structures,
  bounds:packet.bounds,playBounds:packet.cte.playBounds,cliffs:packet.cte.cliffs.map(c=>c.ends),
  ground:geometry.ground.flatMap(g=>g.points),water:segments,sections:spec.transects.map(section),
  vegetation:packet.placements.filter(p=>p.kind==='doodad'&&!p.editorBuilding).map(p=>[p.x,p.y,p.asset]),
  revision,geometryFingerprint:receipt.packetFingerprint??null}));
'''


def sample(spec):
    command = ['node', '--input-type=module', '-e', SAMPLE]
    raw = subprocess.check_output(command, input=json.dumps(spec).encode(), cwd=ROOT)
    return json.loads(raw)


def isolines(triangles, levels):
    edges = np.roll(triangles, -1, axis=1)
    low = triangles[:, :, 2].min(axis=1)
    high = triangles[:, :, 2].max(axis=1)
    for level in levels:
        segments = []
        # Clip an iso height directly to each compiled triangle, preserving split wall fans.
        for tri, sides in zip(triangles[(low < level) & (high >= level)], edges[(low < level) & (high >= level)]):
            points = []
            for a, b in zip(tri, sides):
                if min(a[2], b[2]) < level <= max(a[2], b[2]):
                    t = (level-a[2])/(b[2]-a[2])
                    points.append((a+(b-a)*t)[:2])
            if len(points) == 2 and np.linalg.norm(points[0]-points[1]) > 1e-6:
                segments.append(points)
        yield segments


def style_axis(axis):
    axis.set_facecolor(PAPER)
    axis.tick_params(labelcolor=INK, color='#6e7f80', labelsize=9)
    axis.xaxis.label.set_color(INK)
    axis.yaxis.label.set_color(INK)
    for item in axis.spines.values():
        item.set_color('#627373')


def contour(fig, axis, spec, data):
    ground = np.asarray(data['ground']).reshape(-1, 3, 3)
    water = np.asarray(data['water']).reshape(-1, 3, 3)
    levels = ground[:, :, 2]
    low, high = levels.min(), levels.max()
    # Show the same absolute elevation basis in the color legend and section axes.
    surface = PolyCollection(ground[:, :, :2], cmap=GROUND, norm=Normalize(vmin=low, vmax=high),
                             edgecolors='none', antialiased=False)
    surface.set_array(levels.mean(axis=1))
    axis.add_collection(surface)
    step = spec.get('contourStep', 1)
    for lines in isolines(ground, np.arange(np.ceil(low/step)*step, high, step)):
        axis.add_collection(LineCollection(lines, colors='#e1d2a2', alpha=.58, linewidths=.56))
    if len(water):
        axis.add_collection(PolyCollection(water[:, :, :2], facecolor=WATER, edgecolors='none', alpha=.93, antialiased=False))
    axis.add_collection(LineCollection(data['cliffs'], colors='#e2957b', linewidths=1.05, alpha=.92))
    for row in data['structures']:
        if row.get('kind') not in ('bridge', 'stairs', 'ramp'):
            continue
        a, b = row['start'], row['end']
        axis.plot([a[0], b[0]], [a[1], b[1]], c='#d4b3e2', lw=2.8, zorder=5)
    pine = [(x, y) for x, y, id_ in data['vegetation'] if id_.startswith('pine_')]
    if pine:
        axis.scatter(*zip(*pine), marker='.', c='#182b26', alpha=.61, s=6, linewidths=0)
    for id_ in spec.get('showRoutes', []):
        points = data['routes'].get(id_)
        if points:
            axis.plot(*zip(*points), color=ROUTE, lw=1.85, alpha=.85, zorder=6)
    for i, row in enumerate(data['sections']):
        axis.plot(*zip(*row['points']), color=TRACE[i], lw=1.25, ls='--', alpha=.98, zorder=7)
    for id_, label in spec['labels'].items():
        point = data['anchors'].get(id_) or spec.get('coordinates', {}).get(id_)
        if point is None:
            raise ValueError(f'Missing contour anchor {id_}')
        axis.scatter(*point, c='#fff1d2', s=26, edgecolors='#192b2b', lw=.6, zorder=9)
        off = spec.get('labelOffsets', {}).get(id_, [5, -10])
        axis.annotate(label, point, xytext=off, textcoords='offset points', fontsize=9, color='#fff3de',
                      bbox={'fc':'#21322c', 'alpha':.84, 'ec':'none', 'pad':2}, zorder=10)
    left, top, right, bottom = data['playBounds']
    axis.add_patch(Rectangle((left, top), right-left, bottom-top, fill=False,
                             ec='#d8e3e3', lw=1, ls=':', alpha=.9, zorder=8))
    left, top, right, bottom = data['bounds']
    axis.set(xlim=(left,right), ylim=(bottom,top), aspect='equal', xlabel='세계 X (m)', ylabel='세계 Y (m)')
    axis.set_title(f'실제 CTE 등고선 · {step:g} m 간격', loc='left', color=INK, fontsize=14, pad=12)
    keys=[Line2D([],[],color='#d8e3e3',ls=':',label='Play Bounds'),
          Line2D([],[],color='#e2957b',label='명시 절벽'),Line2D([],[],color=ROUTE,ls='--',label='단면 위치')]
    if len(water):
        keys.append(Line2D([],[],color=WATER,lw=3,label='수면'))
    if any(row.get('kind') in ('bridge','stairs','ramp') for row in data['structures']):
        keys.append(Line2D([],[],color='#d4b3e2',lw=2.8,label='교량·계단·경사로'))
    axis.legend(handles=keys,ncol=2,fontsize=8,facecolor=PAPER,edgecolor='#627373',labelcolor=INK,loc='lower left')
    # Small color strip, independent from map aspect so comparison panels stay aligned.
    color = fig.colorbar(surface, ax=axis, location='bottom', pad=.12, fraction=.044, aspect=28)
    color.set_label('절대 고도 (m)', color=INK)
    color.ax.tick_params(labelcolor=INK, labelsize=9)
    color.outline.set_edgecolor('#627373')


def profile(axis, spec, trace, index):
    data = trace['rows']
    s = np.array([p['s'] for p in data])
    z = np.array([p['ground'] for p in data],dtype=float)
    water = np.array([p['wet'] for p in data],dtype=float)
    connector = np.array([p['connector'] for p in data],dtype=float)
    support = np.array([p['support'] for p in data],dtype=float)
    finite = z[np.isfinite(z)]
    bottom = finite.min()-.7
    axis.fill_between(s, bottom, z, color='#486052', alpha=.77)
    axis.plot(s, z, color='#d8c69b', lw=1.4, label='지면 삼각면')
    if np.any(np.isfinite(water)):
        axis.fill_between(s, z, water, where=np.isfinite(water), color=WATER, alpha=.5)
        axis.plot(s, water, color='#8bd3e4', lw=1.7, label='실제 수면')
    if np.any(np.isfinite(connector)):
        axis.plot(s, connector, color='#d7a6ec', lw=2.5, label='교량·연결 지지면')
    for row in trace['marks']:
        axis.axvline(row['s'], c='#b4c0b7', lw=.74, alpha=.65, ls=':')
        axis.annotate(spec['labels'].get(row['id'], row['id']), (row['s'], .95), xycoords=('data','axes fraction'),
                      ha='right' if row['s'] > s[-1]*.78 else 'left', va='top',
                      xytext=(-4 if row['s'] > s[-1]*.78 else 4, 0), textcoords='offset points', color=INK, fontsize=9)
    axis.set(xlim=(0,s[-1]), xlabel='경로를 따른 수평 거리 (m)' if trace.get('routes') or trace.get('convoy') else '측선을 따른 수평 거리 (m)', ylabel='절대 고도 (m)')
    axis.tick_params(length=3)
    axis.yaxis.grid(alpha=.17, color='#def2e9')
    axis.set_title(trace['title'], color=TRACE[index], loc='left', fontsize=13, pad=10)
    axis.legend(loc='lower right', labelcolor=INK, fontsize=8, frameon=False)
    return {'title':trace['title'],'lengthMeters':round(float(s[-1]),3),'groundMin':round(float(finite.min()),3),
            'groundMax':round(float(finite.max()),3),'startSupport':round(float(support[0]),3),
            'endSupport':round(float(support[-1]),3),
            'maxWaterDepth':round(float(np.nanmax(water-z)),3) if np.any(np.isfinite(water-z)) else 0,
            'connectorSampleMeters':round(float(np.sum(np.diff(s)[np.isfinite(connector[:-1])&np.isfinite(connector[1:])])),3)}


def plot(spec, data, out):
    families={font.name for font in font_manager.fontManager.ttflist}
    cjk=next((name for name in ['Noto Sans CJK KR','Noto Sans CJK JP','NanumGothic'] if name in families),None)
    if not cjk:
        raise RuntimeError('Install a Korean-capable Noto Sans CJK or NanumGothic font.')
    plt.rcParams.update({'font.family':[cjk,'DejaVu Sans'], 'axes.unicode_minus':False})
    figure = plt.figure(figsize=(13.1,7.4), facecolor=PAPER, layout='constrained')
    count = len(data['sections'])
    layout = figure.add_gridspec(count,2,width_ratios=[1.1,1])
    map_axis = figure.add_subplot(layout[:,0]);style_axis(map_axis)
    contour(figure,map_axis,spec,data)
    results=[]
    for i, trace in enumerate(data['sections']):
        axis = figure.add_subplot(layout[i,1]);style_axis(axis)
        results.append(profile(axis,spec,trace,i))
    figure.suptitle(spec['title'], color=INK, fontsize=19, fontweight='bold')
    out.parent.mkdir(parents=True,exist_ok=True)
    figure.savefig(out,dpi=155,facecolor=PAPER)
    plt.close(figure)
    return results


def main():
    argument = argparse.ArgumentParser(description=__doc__)
    argument.add_argument('--spec', type=Path, required=True)
    argument.add_argument('--out', type=Path, required=True)
    argument.add_argument('--only',choices=['01','02'])
    options = argument.parse_args()
    summary=options.out/'terrain-section-values.json'
    results = json.loads(summary.read_text(encoding='utf-8')) if options.only and summary.exists() else {}
    for spec in json.loads(options.spec.read_text(encoding='utf-8')):
        if options.only and spec['id']!=options.only:
            continue
        data = sample(spec)
        results[spec['id']] = {'hmap':spec['hmap'],'packetRevision':data['revision'],
                               'geometryFingerprint':data['geometryFingerprint'],
                               'sections':plot(spec,data,options.out/(spec['id']+'-terrain.png'))}
    summary.write_text(json.dumps(results,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')


if __name__=='__main__':
    main()
