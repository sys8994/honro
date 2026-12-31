"""Mix existing HONRO stems on a common clock."""
from pathlib import Path
import numpy as np,subprocess as sp
from scipy.io.wavfile import write
from functools import lru_cache
R=48000
out=np.zeros((82*R,2),dtype=np.float32)
files={f.stem:f for root in ('shared/assets/sfx','topview/assets/sound/yeonmok','assets/bgm') for f in Path(root).rglob('*.mp3')}
@lru_cache(None)
def sample(key):
 f=files[key]
 return np.frombuffer(sp.check_output(['ffmpeg','-loglevel','error','-i',str(f),'-ar',str(R),'-ac','2','-f','f32le','-']),dtype='<f4').reshape(-1,2)
def play(key,t,level,pan=0,rate=1,dur=90,fadein=.005,fadeout=.035,at=0,echo=0):
 a=sample(key)[int(at*R):]
 a=a[(np.arange(0,min(len(a),R*dur*rate),rate)).astype(int)]
 n=min(len(a),len(out)-round(t*R));a=a[:n]
 fade=np.minimum(1,np.minimum(np.arange(n)/(R*fadein),np.arange(n)[::-1]/(R*fadeout)))
 a=a*(fade*level/(.0001+abs(a).max()))[:,None]*np.sqrt([1-pan,1+pan])
 for dt,vol in [(0,1),(.127,echo),(.287,.56*echo),(.52,.29*echo),(.76,.16*echo)]:
  i=round((t+dt)*R);k=min(n,len(out)-i)
  if k>0:out[i:i+k]+=vol*(a[:k,::-1] if dt else a[:k])
play('river',0,.054,-.23,.92,19,1.4,6)
play('evening',0,.041,.23,1,25,1,8)
play('canopy',1,.088,0,.8,39,4,5)
play('gust',4.78,.097,.4,.67,echo=.23)
play('branch',7.3,.093,.48,.72,echo=.22)
play('bell-tug-2',10,.049,-.18,.61,echo=.37)
play('far-animal',10.7,.072,-.45,.74,echo=.23)
for j in range(6):
 t=13.13+.92*j
 play('step-'+str(1+j%5),t,.137-.009*j,.17*(-1)**j,.86+.07*(j%3),echo=.15)
 play('fold',t-.09,.041,0,.8)
play('13_연목_그림자밟기',15.5,.126,0,1,24.8,6,2.6)
play('curse_attach',18,.142,-.15,.62,echo=.4)
play('gasp',21.4,.086,-.12,.83,echo=.2)
play('snarl',23.01,.154,.19,.57,echo=.36)
play('spirit_depart',24.5,.113,.19,.5,echo=.23)
play('fold',27.09,.105,.1,.83)
play('bow_charge',28.46,.159,.24,.52)
play('scrape',30.85,.083,.28,.6)
play('bow_charge',31.23,.157,-.28,.44)
play('gasp',35.12,.109,-.08,.85)
play('gust',36.25,.067,0,.65,3.48,.14,1.2)
play('timber',38.3,.11,-.42,.45,1.45,.2,.45)
play('bowstring_release',40.96,.66,0,.9,echo=.26)
play('draft',41.22,.29,-.28,.51,echo=.35)
play('gust',41.38,.208,.21,.42,6.52,.1,1.2)
play('enemy_wing',43.64,.134,-.47,.57)
play('draft',44.28,.187,.49,.49)
play('bow_hit',47.94,.5,.08,.79,echo=.25)
play('timber',48.03,.39,-.09,.57,echo=.34)
play('branch',48.47,.191,.32,.77)
play('draft',50.34,.105,-.31,.57)
play('rock_impact',52.6,.54,0,.71,echo=.37)
play('mukjong-b',52.62,.44,0,.76,echo=.33)
play('far-toll',52.68,.32,-.13,.57,echo=.32)
play('gust',53.22,.236,.33,.67)
play('enemy_clatter',55.62,.099,-.49,.85)
play('step_jump',56.46,.217,-.5,.87)
play('blade_launch',57.27,.24,-.41,.79)
play('sword_swing',58.05,.46,-.16,.75,echo=.27)
play('sword_hit',58.54,.37,.1,.72,echo=.38)
play('spirit_hit',58.65,.194,.4,.6)
play('qi_charge',60.51,.234,.22,.67)
play('qi_launch',62.35,.292,.33,.8)
play('cheonroe_thunder',62.58,.52,0,.72,echo=.24)
play('thunder_hit',63.3,.312,-.16,.87)
play('spirit_depart',64.3,.16,-.28,.67,echo=.4)
play('canopy',64.98,.042,-.12,1,16.4,1.5,3)
play('river',65,.07,.24,1,16.8,3,2)
play('gasp',66.75,.083,0,.92)
play('12_연목_물그늘',65,.204,0,1,17,3.7,2.6)
play('fold',68.75,.091,.16,.69)
play('talisman',71.95,.057,-.18,.73)
play('fold',72.24,.05,0,.75)
play('far-toll',76.6,.148,0,.89,5.3,.08,2.1,echo=.25)
print('before limiter',np.max(abs(out)))
write('mix.wav',R,(np.tanh(out*1.82)*31200).astype('int16'))
