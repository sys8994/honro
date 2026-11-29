"""Act I field authoring sheet. Coordinates are 180-unit navigational cells.
Named routes connect real mission sites. Ridge polygons are drop-offs (shot across);
crossings and stairs are explicit cut-outs. A route by itself never opens collision.
"""
from dataclasses import dataclass
@dataclass
class Field:
    title: str
    size: tuple
    places: dict
    roads: list
    drops: list
    water: list
    structures: list
    steps: list
    convoy: list
    actors: dict
    climate: str

def pts(value):
    return [tuple(map(float,p.split(','))) for p in value.split()]
def sites(value):
    return {p.split(':')[0]:pts(p.split(':')[1])[0] for p in value.split()}
def field(title,size,places,roads,drops,water,props,stairs,convoy,actors,climate):
    return Field(title,size,sites(places),roads.split('|'),[pts(s) for s in drops.split('|') if s],
                 [pts(s) for s in water.split('|') if s],[(p.split(':')[0],*pts(p.split(':')[1])[0]) for p in props.split()],
                 [pts(s) for s in stairs.split('|') if s],convoy.split(),dict(p.split(':') for p in actors.split()),climate)
FIELDS={
2:field('강 건너 상여길',(38,29),
'start:3,12 archerPerch:5,12 procession:4,19 leadBearer:5.05,19.46 rearBearer:2.95,18.76 priest:5.95,19.08 family:3.75,20.45 leftBasin:13,21 rightBasin:25,20 rightShelf:31,11 exit:35,18 safeDescentUpper:7,11.9 safeDescentLower:16.2,18.6 firstWing:6.5,17.7 eastWing:27,12',
'start archerPerch safeDescentUpper 10,10.6 15,11.9 17.5,12.7 22,11.6 27,9.3 rightShelf 35,13|procession 8,20 leftBasin 18,19 21,18 rightBasin 30,19 exit|safeDescentUpper safeDescentLower leftBasin|29.9,11.2 20.7,17.9 rightBasin',
'-4,-4 14,-4 14,1.1 10.7,3.6 8.4,4.0 5.3,6.5 -3,8.3|16,-4 34,-4 32,2.5 28.2,4.6 25,4.2 21,6.2 18.2,5|8,32 12.8,25.1 16,23.9 19.2,25 22.7,24.6 26,28.3 28,33',
'-3,14.15 2.4,13.9 4.8,13.15 8,12.6 10,13.0 12,14.1 16,14.8 19.4,14.1 21.1,12.6 25.6,11.65 29,12.25 33.4,14.0 40,13.35 41,17.6 34.8,17.5 29.5,17.3 25.2,15.8 23,16.4 19.3,17.5 15.2,18.15 11.7,17.9 8,16.65 5,16.95 1,18.0 -3,18.4',
'funeral_flags:5,19.8 funeral_flags:30.7,18.1 lookout:4.8,9.8 ruin_gate:35.8,18.8 stone_lantern:2,17.7 cargo:12,22 boulder:24,10 guardtree:31,8',
'','procession 8,20 leftBasin 18,19 21,18 rightBasin 30,19 exit',
'p-archer:start objective:procession ally-bokman:leadBearer ally-baeksan:rearBearer npc-damheo:priest npc-yeonsil:family foe-1:firstWing foe-4:eastWing','river'),
3:field('서낭나루',(38,28),
'start:3,17 ferry:10,15 mudflat:16,21 cargo:23,13 ledger:32,10 roof:33,8 exit:36,8',
'start 6,19 ferry 13,18 mudflat 20,20 22,16 cargo 28,14 ledger exit|start 6,12 9,8 15,7 21,10 cargo|mudflat 23,23 30,21 33,16 ledger',
'0,3 8,1 17,2 16,4 10,5 7,7 2,8|25,5 30,2 38,1 38,5 35,6 29,6',
'0,24 7,18 11,19 13,21 17,24 23,26 29,25 38,22 38,28 0,28|10,13 12,11 17,10 19,12 18,14 16,16 14,16 13,14',
'terrace_wall:21.1,11.5 bell_rack:10,17.4 hut:33.1,8.2 shed:22,11 cargo:23.4,12.8 cargo:25,15 broken_pier:10.4,16.8 stone_lantern:5,12 bridgepost:14,19',
'20,10 21,12 23,13|30,21 32,18 33,16','',
'p-archer:start p-mage:start midboss-stage3:mudflat npc-hwigyeom:cargo ledger:ledger','ferry'),
4:field('문 밖에 남은 사람들',(37,29),
'start:10,16 gate:10,14 leftLane:7,22 cartChoke:19,16 rightLane:30,12 exit:4,8 watch:28,6 westVantage:12,8',
'leftLane 6,18 gate 14,14 cartChoke 24,14 rightLane 34,14|leftLane 14,23 22,21 26,17 rightLane|gate westVantage 18,6 23,8 watch 32,8 rightLane|gate 7,11 exit',
'0,0 22,0 19,3 14,5 8,5 3,7 0,9|13,18 18,17 21,18 18,20 14,20|25,8 27,8 29,9 27,10 24,10',
'0,24 5,25 14,27 24,24 30,21 37,21 37,29 0,29',
'palisade:8.15,12.65 palisade:11.8,15.6 palisade:6.9,10.6 bell_rack:5.8,8.2 lookout:28.4,5.0 grain_cart:18.6,15.1 hut:4,6.2 shed:8,9 stone_lantern:11.5,13 ruin_gate:3.4,7',
'12,8 11,10 10,13|28,6 30,8 30,11','',
'p-archer:start p-mage:start objective:gate npc-hwigyeom:gate npc-chunrye:exit','palisade'),
5:field('폭포 틈의 한 발',(39,30),
'start:3,18 upperEntry:9,11 upperShot:25.2,15.53 shotGap:25.2,15.53 roost:20,7 lowerApproach:11,21 shoreShot:22,16 basin:20,21 receiver:25,20 ritualWest:24.5,20 ritualEast:25.5,20 pineSentry:24.0,14.8 waterfallFoot:27.65,11.96 cleat:29,10 exit:25,20',
'start 7,13 upperEntry 15,11 20,12 21,14 upperShot|start 6,21 lowerApproach 16,23 basin receiver|upperEntry 13,14 16,17 shoreShot 23,18 receiver|receiver 25.4,18 upperShot 21.9,16.1|roost 17,9 16,13 shoreShot',
'-4,-3 15,-4 15,2 13,4.4 9,5.6 5.4,8.3 -4,11|4,-3 19,-3 20.3,3 17.4,6.9 16,8.2 14,8.9 10,9.4 9,7.5|24,-4 41,-4 41,15.5 36.4,16.3 33.45,15.6 31.4,13 28.4,9.4 26.4,7.1 24.3,5.4',
'23.6,5.25 26.3,5.8 28.3,9.0 30.8,12.1 32.5,13.5 34.3,14.7 35.6,16.3 34.7,18.8 33.15,20.4 34.1,21.9 37.3,22.2 41,21.6 42,33 -3,33 -3,26.4 10,25.6 19,26.5 25.8,24.6 30.3,23.7 31.4,22 30.6,20.4 29,19.1 27.45,18.7 26.7,17.4 26.2,15.6 25.05,14.15 23.5,13.8 22.1,13.05 21.45,11.55 20.7,9.45 21.55,7.1',
'terrace_wall:23.15,14.8 terrace_wall:23.6,19.1 lookout:19.65,10.3 altar:25.7,19.1 guardtree:20.8,6 stone_lantern:24,21 stone_lantern:24.1,16.5 pine_b:21.0,6.7 pine_a:22.2,5.6 pine_b:23.2,5.5 pine_a:24.9,3.4 pine_b:27.1,2.1 pine_b:28.7,2.4 pine_a:34.4,4.1 pine_b:35.9,6.1 pine_a:37.1,8.4 pine_b:37.4,10.3 pine_a:37.7,14.4 pine_b:37.2,16.1 pine_a:35.6,18.7 pine_b:30.4,18.95 pine_a:27.5,19.75 pine_b:21.7,14.0',
'9,10 11,12 13,13','',
'p-archer:start p-mage:start watch-5-pine-shot-5-1:pineSentry receiver-5:receiver cliff-cleat:cleat','fall'),
6:field('끊어진 나무다리',(42,30),
'start:3,11 westHead:9,15 westDeck:11,11 midDeck:18,11 pillarNest:21,18 rescue:25,21 eastHead:31,16 exit:39,11',
'start 6,10 westDeck 15,9 midDeck|start 5,14 westHead 12,18 16,21 pillarNest rescue 28,19 eastHead 35,15 exit|westHead 9,20 13,24 20,25 rescue|eastHead 30,12 34,9 exit',
'12,11 16,10 20,9 25,9 28,11 26,14 23,16 19,17 15,15 11,14|31,4 37,3 42,3 42,8 37,7 33,8',
'0,25 9,24 16,27 24,25 29,22 34,22 42,20 42,30 0,30',
'terrace_wall:29.3,18.8 bell_rack:26.7,22.3 broken_pier:13,16.9 broken_pier:24.3,19.6 lookout:8,9 shed:39.8,9.5 ruin_gate:38.6,11 stone_lantern:24,22',
'9,15 11,17 13,19|31,16 30,14 30,12','rescue 28,19 eastHead 35,15 exit',
'p-archer:start p-mage:start p-knight:start objective:rescue ally-ropeguard:westHead midboss-stage6:pillarNest marker-7:exit','ravine'),
7:field('돌당골',(38,33),
'start:3,25 resident1:9,24 knot1:13,23 turn1:19,18 resident2:28,18 hollow:26,20 resident3:22,8 upperShrine:24,6 exit:31,7',
'start 6,26 resident1 knot1 16,20 turn1 23,17 resident2|resident1 9,19 10,15 14,12 18,11 resident3 upperShrine|turn1 17,15 18,11|hollow 30,20 33,16 30,12 26,10 resident3|resident2 30,15 31,10 exit',
'0,6 7,5 13,5 16,7 14,9 8,11 4,13 0,14|12,16 15,14 16,16 15,19 12,20|20,12 24,11 28,13 27,15 23,15 20,16',
'0,29 9,28 14,29 22,26 29,24 38,21 38,33 0,33',
'terrace_wall:12.8,13.1 terrace_wall:18.4,12.2 funeral_flags:23.4,6.6 hut:8,23 hut:28.8,16.4 hut:21,6.5 guardtree:24.5,5.4 shrine:26,6.8 cargo:8,25.7 stone_lantern:14,12.9',
'10,15 14,12 18,11|17,15 18,11 22,8|30,15 31,12 31,10','',
'p-archer:start p-mage:start p-knight:start resident-1:resident1 resident-2:resident2 resident-3:resident3 resident-marker-1:resident1 resident-marker-2:resident2 resident-marker-3:resident3','village'),
8:field('돌아오는 빈 상여',(54,34),
'start:3,22 spawn:3,22 store:12,18 knotWest:16,16 courtyard:32,23 storeHollow:24,24 knotEast:44,13 bier:48,12 exit:51,17',
'start 8,22 store knotWest 20,18 24,21 courtyard 38,22 43,19 knotEast bier exit|store 11,13 16,10 25,9 33,12 38,13 knotEast|start 8,26 17,27 storeHollow courtyard|courtyard 35,25 42,25 48,21 exit',
'18,12 23,11 29,12 32,15 29,17 24,16 20,15|0,3 15,3 22,4 19,6 12,7 6,9 0,8|39,15 41,15 42,16 40,18 38,18',
'0,30 11,29 22,31 33,29 40,28 47,27 54,25 54,34 0,34',
'funeral_flags:14.4,14.5 funeral_flags:45.4,15.5 bell_rack:34.4,21.6 shed:11.3,16 shed:13.5,12 cargo:14.2,16.9 shrine:46,9.5 guardtree:36.9,19 ruin_gate:51,15 boulder:20,13.8',
'16,16 18,17 20,18|44,13 43,16 43,19','bier 47,15.4 43,19 38,22 courtyard',
'p-archer:start p-mage:start p-knight:start bier-knot-0:knotWest bier-knot-1:knotEast boss:bier','store'),
9:field('바람 없는 마당',(36,30),
'start:4,20 receiverWest:10,16 well:18,15 receiverEast:27,12 sodan:31,9 exit:33,8 lookout:18,8',
'start 6,17 receiverWest 14,18 20,18 23,16 receiverEast 30,12 sodan exit|receiverWest 10,12 14,9 lookout 23,8 receiverEast|start 10,23 18,24 25,21 29,18 receiverEast',
'0,3 7,2 14,3 12,6 7,7 2,10 0,9|14,12 17,10 19,11 18,13 15,14|22,19 24,18 25,19 23,21',
'30,20 32,17 36,15 36,24 32,24',
'funeral_flags:16.7,13.5 terrace_wall:20.6,14.3 well:18,15 altar:9.3,15.1 altar:27.7,11.1 hut:6,13 hut:30,7 lookout:18.6,7 ruin_gate:33.5,8 stone_lantern:22,17',
'14,9 12,11 10,13|23,8 25,10 27,12','',
'p-archer:start p-mage:start p-knight:start receiver-west:receiverWest receiver-east:receiverEast npc-sodan:sodan','still'),
10:field('소단 — 놓지 못한 밤',(41,32),
'start:4,22 receiverWest:11,17 westHall:13,11 ritual:21,15 altar:21,12 eastHall:29,11 receiverEast:32,17 outerEast:35,20 exit:38,21',
'start 7,20 receiverWest 16,16 ritual 26,16 receiverEast outerEast exit|receiverWest westHall 17,10 altar 25,10 eastHall receiverEast|start 12,24 20,24 27,23 outerEast|ritual 21,19 20,24',
'0,2 11,2 17,3 15,6 10,6 6,9 0,10|26,3 34,2 41,2 41,8 34,7 29,7|13,19 15,18 17,19 16,21 13,21|25,19 27,18 29,19 28,21 26,21',
'0,27 9,26 17,28 24,27 33,25 41,25 41,32 0,32',
'bell_rack:12.1,16.0 bell_rack:31,15.7 funeral_flags:19.4,14.5 funeral_flags:22.1,15.7 shrine:12.9,9.4 shrine:29.1,9.4 altar:21.3,10.7 guardtree:20,12.1 ruin_gate:36.9,20 stone_lantern:10.7,15.4 stone_lantern:32.3,15.4',
'13,11 12,14 11,17|29,11 30,14 32,17','ritual 26,16 receiverEast outerEast exit',
'p-archer:start p-mage:start p-knight:start boss:ritual sodan-binding:altar receiver-west:receiverWest receiver-east:receiverEast','ritual')
}

# Decks carry their own walkable footprint. At the collapsed bridge the two
# abutments end over open air, leaving the rescue route along the lower bank.
DECKS = {
    2: [('willow-ford', (7,11.9), (16.2,18.6), 54, False), ('reed-ford', (29.9,11.2), (20.7,17.9), 49, False)],
    3: [('ferry-quay', (9.6, 14.1), (16.1, 11.0), 49, False)],
    6: [('west-remnant', (10.3, 9.4), (18.7, 11.2), 54, True),
        ('east-remnant', (27.4, 12.0), (22.3, 10.9), 54, True)],
}

# Live warning owners select a side; both physical formations face the same
# approach. A blocked wave keeps its warning and may use the second formation.
BIER_ENTRIES = {
    'west': [(13.5,19.3),(16.2,18.5)],
    'upper-branch': [(32.2,20.0),(36.3,21.0)],
    'east': [(34.5,21.0),(36.7,24.5)],
    'west-shoulder': [(21.2,9.0),(24.2,8.6)],
    'east-hatch': [(45.0,17.2),(46.0,19.5)]
}

# Ground anchors along each high escarpment. The same granite face can be
# extended with overlapping cells. Native playable boundaries are the polygons above.
HIGH_RIDGES={
    5:[(25.65,5.8,1.05),(26.42,6.93,1.08),(27.25,8.13,1.04),
       (30.85,12.92,1.02),(31.65,14.08,1.08),(32.45,15.25,.92)]
}

# The upper stream drains into the crown of the face, on the inaccessible upland.
# Cross-section half-widths are in projected map pixels; the crown fans broadly
# just before the vertical drop. Last section reaches the physical lip exactly.
HEADWATERS={5:[(41,-1.8,60),(38.2,-.55,72),(36.7,.68,50),(36.75,1.45,48),
               (35.4,2.4,46),(34.8,2.85,61),(33.5,2.65,66),(32.4,3.12,49),
               (31.8,4.12,47),(31.42,4.7,54),(30.45,5.05,83),
               (29.67,5.24,130),(29.0,6.14,176)]}
