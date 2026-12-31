#!/usr/bin/env python3
"""저장소의 Noto Serif KR 조각에서 자막에 필요한 글자가 든 것을 풀어 놓는다.   python3 font.py OUT_DIR"""
import glob,json,os,sys
from fontTools.ttLib import TTFont
here=os.path.dirname(os.path.abspath(__file__));out=sys.argv[1];os.makedirs(out,exist_ok=True)
need=set('혼로 '+''.join(w[2] for w in json.load(open(here+'/timeline.json'))['words']));where={}
for p in sorted(glob.glob(here+'/../../shared/assets/fonts/noto-serif-kr/*.woff2')):
    f=TTFont(p);got={c for c in need if ord(c) in f.getBestCmap()}-set(where)
    if got:
        f.flavor=None;q=os.path.basename(p)[:-6]+'.ttf';f.save(out+'/'+q);print(q,''.join(sorted(got)),[ (a.axisTag,a.minValue,a.maxValue) for a in f['fvar'].axes] if 'fvar' in f else 'static')
        for c in got:where[c]=q
json.dump(where,open(out+'/where.json','w'),ensure_ascii=False);print('없는 글자',need-set(where))
