import {ACTIONS,EXPRESSIONS} from './archer.js'
import {writeFile} from 'node:fs/promises'
const actions=Object.entries(ACTIONS).map(([k,[label,duration,loop]])=>[label,k,duration,loop?'반복':'한 번'])
const emotions=Object.entries(EXPRESSIONS).map(([k,[label]])=>[label,k])
const rows=list=>list.map(a=>'| '+a.join(' | ')+' |').join('\n')
await writeFile('../Controls.md','# 동작 식별자\n\n| 동작 | action | 길이 (초) | 재생 |\n|---|---|---:|---|\n'+rows(actions)+'\n\n## 표정 식별자\n\n| 표정 | expression |\n|---|---|\n'+rows(emotions)+'\n')
