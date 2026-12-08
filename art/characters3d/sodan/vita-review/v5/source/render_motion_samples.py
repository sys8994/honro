import rebuild_v5 as m
poses=[('Walk',.25),('Run',.25),('AirLoop',.2),('Curse',.5),('Summon',.5),('Ward',.5)]
m.sheet([m.render(5,30,True,p,w=390,h=560) for p in poses],[f'V5 / {p[0]}' for p in poses],'motion-samples.jpg',3)
