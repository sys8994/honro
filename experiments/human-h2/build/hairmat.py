"""Charcoal black hair for bpy: from hairmat import hairmat. Chiang model, direct colour so that thin locks do not turn red against the light.
rough = longitudinal roughness (width of the sheen along the strand), radial = azimuthal roughness, dark scales all strand colours,
coat = share of polished cuticle: narrows only the first, colourless highlight, rnd = spread of the roughness from strand to strand (breaks the sheen into fine lines),
ior = strength of the sheen (1.55 is bare keratin, 1.6 combed hair).
The colours are neutral to slightly cool, so a warm lamp gives a warm glint but the body of the hair stays charcoal."""
import bpy
RAMP=((0,(.0050,.0054,.0068)),(.55,(.0110,.0116,.0139)),(.86,(.0188,.0194,.0222)),(1,(.0285,.0287,.0315)))
def hairmat(name='SEOLO_hair',rough=.15,radial=.28,dark=.55,coat=.12,rnd=.6,ior=1.6):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;n.clear();h=n.new('ShaderNodeBsdfHairPrincipled');u=n.new('ShaderNodeOutputMaterial');h.model='CHIANG';h.parametrization='COLOR'
    for k,v in {'Roughness':rough,'Radial Roughness':radial,'Coat':coat,'IOR':ior,'Random Roughness':rnd}.items(): h.inputs[k].default_value=v
    i=n.new('ShaderNodeHairInfo');r=n.new('ShaderNodeValToRGB');l.new(i.outputs['Random'],h.inputs['Random']);l.new(i.outputs['Random'],r.inputs[0]);e=r.color_ramp.elements
    for x,(p,c) in zip((e[0],e.new(.55),e.new(.86),e[-1]),RAMP): x.color=(*[y*dark for y in c],1)
    l.new(r.outputs[0],h.inputs['Color']);l.new(h.outputs[0],u.inputs[0]);return m
