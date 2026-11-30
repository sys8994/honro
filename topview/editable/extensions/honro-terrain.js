// Tiled 1.11+. Save the editor document, then validate the very same TMJ as CI.
function owner(){
    const map=tiled.activeAsset;
    if(!map||!map.isTileMap||!map.fileName)return null;
    return FileInfo.joinPaths(FileInfo.path(map.fileName),'../../authoring/compile.py');
}
function validate(){
    const map=tiled.activeAsset,script=owner();
    if(!script||!File.exists(script)){tiled.alert('editable/terrain의 TMJ를 여세요.');return false;}
    // Serialize unsaved edits next to the real map so a failed placement
    // can be highlighted before the author chooses Save.
    const temp=FileInfo.joinPaths(FileInfo.path(map.fileName),'.honro-editor-check.tmp');
    const error=tiled.mapFormat('json').write(map,temp);
    if(error){tiled.alert(error);return false;}
    const proc=new Process();let code;
    try{code=proc.exec('python3',[script,'--validate',temp],false);}
    finally{File.remove(temp);}
    if(code===0){tiled.log('혼로 지형 검사 통과');return true;}
    const problem=proc.readStdErr()||proc.readStdOut()||'Python / Shapely 실행 환경을 확인하세요.';
    for(let i=0;i<map.layerCount;i++){const layer=map.layerAt(i);if(layer.isObjectLayer)
        for(const object of layer.objects)if(problem.indexOf(': '+object.name+':')!==-1){map.currentLayer=layer;map.selectedObjects=[object];}}
    tiled.alert(problem);return false;
}
function action(id,title,run){const a=tiled.registerAction(id,run);a.text=title;if(id==='HonroValidate')a.shortcut='Ctrl+Alt+V';return {action:id};}
const actions=[action('HonroValidate','혼로 · 지형/배치 검사',validate)];
for(const delta of [-1,1])actions.push(action('HonroTier'+(delta>0?'Up':'Down'),'혼로 · 선택한 평탄면 '+(delta>0?'한 단 올리기':'한 단 내리기'),()=>{
    const map=tiled.activeAsset;if(!owner()||(!map.currentLayer||map.currentLayer.name!=='Elevation'))return;
    map.macro('혼로 고도 변경',()=>{for(const obj of map.selectedObjects)obj.setProperty('level',Math.max(-1,(obj.property('level')||0)+delta));});validate();
}));
tiled.extendMenu('Map',actions);

// Place a point using Tiled's Insert Point tool. This action turns the
// selected draft into a registered doodad and refuses an illegal placement.
const register=action('HonroRegisterDoodad','혼로 · 선택한 점에 Doodad 배치',()=>{
    const map=tiled.activeAsset;if(!owner()||map.currentLayer.name!=='Doodad'||map.selectedObjects.length!==1)return;
    const obj=map.selectedObjects[0],file=new TextFile(FileInfo.joinPaths(FileInfo.path(map.fileName),'doodads.json'),TextFile.ReadOnly);
    const library=JSON.parse(file.readAll());file.close();
    const id=tiled.prompt(Object.keys(library).filter(key=>library[key].type!=='bridge').sort().join(' · '),obj.property('asset')||'pine_a');
    if(!library[id]||library[id].type==='bridge')return;
    const zone=tiled.prompt('이 발점이 속하는 Zone 이름',obj.property('zone')||'upland');if(!zone)return;
    map.macro('Doodad '+id,()=>{if(!obj.name)obj.name=id+'-'+obj.id;obj.setProperty('asset',id);obj.setProperty('zone',zone);obj.setProperty('scale',1);});
    if(!validate())tiled.trigger('Undo');
});
tiled.extendMenu('Map',[register]);
tiled.extendMenu('Map',[action('HonroBake','혼로 · 저장한 지도 컴파일 및 미리보기 굽기',()=>{
    const map=tiled.activeAsset,script=owner();if(!script||!validate())return;
    if(map.modified){tiled.alert('Ctrl+S로 지도 원본을 저장한 뒤 다시 실행하세요.');return;}
    const proc=new Process();
    for(const args of [[script,map.fileName],[FileInfo.joinPaths(FileInfo.path(script),'../tools/bake-campaign.py'),FileInfo.baseName(map.fileName)]]){
        if(proc.exec('python3',args,false)!==0){tiled.alert(proc.readStdErr()||proc.readStdOut());return;}
    }
    tiled.log('지형과 보행 경계가 갱신됐습니다. 미리보기 이미지와 게임을 다시 여세요.');
})]);

// Structural modules start as authored two-point polylines. Both the dialog and
// scripted edits go through the same full-width landing and water-socket checks.
tiled.extendMenu('Map',[action('HonroConnector','혼로 · 선택한 선에 연결 구조 배치',()=>{
    const map=tiled.activeAsset;
    if(!owner()||map.selectedObjects.length!==1)return;
    const layer=map.currentLayer.name,obj=map.selectedObjects[0];
    if(layer!=='Connector'&&layer!=='Waterfall'){tiled.alert('Connector 또는 Waterfall 층에 두 점짜리 선을 먼저 그리세요.');return;}
    const fall=layer==='Waterfall';
    const key=fall?'socket':'kind',allowed=fall?['open','grotto']:['bridge','pier','stairs','ramp'];
    const kind=tiled.prompt(allowed.join(' / '),obj.property(key)||allowed[0]);
    if(allowed.indexOf(kind)<0)return;
    let width;
    if(!fall){
        width=Number(tiled.prompt('지도 픽셀 기준 통로 폭 (20–180)',String(obj.property('width')||64)));
        if(!isFinite(width)||width<20||width>180)return;
    }
    map.macro('연결 구조 '+kind,()=>{
        if(!obj.name)obj.name=kind+'-'+obj.id;
        obj.setProperty(key,kind);
        if(!fall)obj.setProperty('width',width);
    });
    if(!validate())tiled.trigger('Undo');
})]);


// Minor samples are defined on the selected Major surface in atlas coordinates.
// Reuse Tiled selection and the real compiler to preview conflicts before save.
tiled.extendMenu('Map',[action('HonroMinor','혼로 · 선택한 미세 고도 지정',()=>{
    const map=tiled.activeAsset,layer=map.currentLayer;
    if(!owner()||layer?.name!=='MinorElevation'||!map.selectedObjects.length)return;
    const objects=map.selectedObjects,first=objects[0];
    const mode=tiled.prompt('point / offset / flat / smooth / generate',
        first.property('mode')||'offset');
    if(!['point','offset','flat','smooth','generate'].includes(mode))return;
    const level=tiled.prompt('Major 층 (0, 1, …)',String(first.property('level')??0));
    if(level===null||!/^\d+$/.test(level))return;
    const height=['point','flat','offset'].includes(mode)
        ?tiled.prompt('미세 고도 (-5~5, 한 단위 0.05m)',String(first.property('height')??0)):'0';
    if(height===null||!/^[-+]?[0-5]$/.test(height))return;
    const strength=mode==='generate'
        ?tiled.prompt('자동 굴곡 강도 (0–1.5)',String(first.property('strength')??1)):'1';
    if(strength===null||strength.trim()===''||!isFinite(Number(strength))||Number(strength)<0||Number(strength)>1.5)return;
    map.macro('혼로 미세 고도 편집',()=>{for(const obj of objects){
        if(!obj.name)obj.name='minor-'+obj.id;
        obj.setProperty('mode',mode);obj.setProperty('level',Number(level));
        obj.setProperty('height',Number(height));obj.setProperty('strength',Number(strength));
    }});
    if(!validate())tiled.trigger('Undo');
})]);
