from pathlib import Path
import base64,io,json
from PIL import Image,ImageDraw
import sys
out=Path(sys.argv[1] if len(sys.argv)>1 else 'tests/generated');out.mkdir(parents=True,exist_ok=True)
photos=[]
for i,size in enumerate([(640,480),(480,640),(640,640)]):
 im=Image.new('RGB',size,[(100,180,220),(220,130,100),(100,180,130)][i]);ImageDraw.Draw(im).text((40,40),'TEST PHOTO '+str(i+1),fill='white');b=io.BytesIO();im.save(b,format='PNG');photos.append('data:image/png;base64,'+base64.b64encode(b.getvalue()).decode());im.save(out/f'photo-{i}.png')
s=Path('dream.html').read_text().replace('<head>','<head><script id="embedded-tree-photos" type="application/json">'+json.dumps(photos)+'</script>',1)
(out/'embedded.html').write_text(s)
# Isolated in-page harness: synthetic landmarks are logic tests, never represented as real camera tests.
harness=r'''<script data-tree-runtime="1">
const qaOutput=document.createElement('pre');qaOutput.id='qa-results';qaOutput.dataset.treeRuntime='1';qaOutput.style='position:fixed;top:50px;left:10px;background:#000c;color:white;z-index:9999;max-height:35vh;overflow:auto;font:12px monospace';document.body.append(qaOutput);
button('QA 点击结果',()=>{for(let i=0;i<100;i++)renderGifts(15,cameraAt(15,false),true);qaOutput.textContent=JSON.stringify(window.__treeDiagnostics());});
button('QA 打包',async()=>{const file=await buildPhotoFile();await fetch('/qa-export',{method:'POST',body:await file.text()});const a=document.createElement('a');a.id='qa-file';a.dataset.treeRuntime='1';a.textContent='打开实际打包文件';a.href='/actual-packed.html';a.style='position:fixed;top:10px;left:10px;z-index:9999;background:white;color:black';document.body.append(a);qaOutput.textContent=JSON.stringify({fileName:file.name,bytes:file.size,templateHasProductionFetch:(await file.text()).includes("fetch('https://zgj0818.github.io"),runtimeCount:(await file.text()).match(/data-tree-runtime=/g)?.length||0});});
button('运行回归',()=>{
 const results=[];const check=(name,ok)=>results.push({name,pass:!!ok});
 check('embedded photos decoded',gifts.length===3&&gifts.every(g=>g.img.complete));
 check('idle never focuses',focused===null&&diagnostics.focusChanges===0);
 const frame=(time)=>{elapsed=time;paint(time);};frame(15);
 check('closed full images explicitly hidden',gifts.every(g=>g.img.style.visibility==='hidden'));
 check('ice spheres visible',gifts.every(g=>g.shell.style.opacity==='1'&&g.e.style.visibility==='visible'));
 focusGift(gifts[0],'invalid');check('reject unauthorized focus',focused===null);
 focusGift(gifts[0],'pinch');check('reject camera-off pinch',focused===null);
 const hand=(kind)=>{const l=Array.from({length:21},()=>({x:.5,y:.7}));l[0]={x:.5,y:.9};l[9]={x:.5,y:.7};for(const [j,i] of [8,12,16,20].entries()){l[i-2]={x:.42+j*.05,y:.7};l[i]={x:.42+j*.05,y:kind==='fist'?.8:.4};}l[4]={x:.2,y:.6};if(kind==='pinch'){l[8]={x:.42,y:.65};l[4]={x:.43,y:.65};}return l;};
 diagnostics.gesture=true;pinchLatched=true;lastPinchAt=-Infinity;resetHand();let now=1000;
 const feed=(kind,count=8)=>{for(let i=0;i<count;i++){processHand(hand(kind),now);now+=65;}};
 feed('open');check('open scatters',interaction.target===1);
 feed('pinch');check('first deliberate pinch selects first',focused===gifts[0]);const count=diagnostics.focusChanges;
 feed('pinch',20);check('held pinch does not repeat',diagnostics.focusChanges===count);
 processHand(null,now);now+=200;feed('pinch');check('lost hand does not rearm held pinch',diagnostics.focusChanges===count);
 feed('open');feed('pinch');check('release then pinch advances once',focused===gifts[1]&&diagnostics.focusChanges===count+1);
 feed('fist');check('fist gathers without photo advance',interaction.target===0&&focused===null&&diagnostics.focusChanges===count+1);
 // Compact pinch: outer fingers can be naturally curled; 2 frames at 80ms should work.
 feed('open');const beforeCompact=diagnostics.focusChanges;
 const compact=hand('pinch');for(const i of [12,16,20])compact[i]={x:compact[i].x,y:.8};
 processHand(compact,now);now+=80;processHand(compact,now);now+=80;
 check('compact pinch without straight outer fingers',diagnostics.focusChanges===beforeCompact+1);
 // A partial 0.50-palm release should rearm without fully opening the hand.
 const partial=hand('pinch');partial[4]={x:partial[8].x+.10,y:partial[8].y};
 processHand(partial,now);now+=80;processHand(partial,now);now+=80;
 const softer=hand('pinch');softer[4]={x:softer[8].x+.074,y:softer[8].y};
 processHand(softer,now);now+=80;processHand(softer,now);now+=80;
 check('partial release and softer pinch advance',diagnostics.focusChanges===beforeCompact+2);
 const afterSoft=diagnostics.focusChanges;
 const jitter=hand('pinch');jitter[4]={x:jitter[8].x+.086,y:jitter[8].y};
 for(let i=0;i<12;i++){processHand(i%2?jitter:softer,now);now+=80;}
 check('threshold jitter cannot repeat held pinch',diagnostics.focusChanges===afterSoft);
 feed('fist');check('compact fist still gathers',interaction.target===0&&focused===null);
 diagnostics.gesture=false;feed('pinch');check('disabled recognizer inert',focused===null);
 focusGift(gifts[2],'tap');for(let i=0;i<100;i++)renderGifts(15+i/60,cameraAt(15,false),true);check('photo unfolds fully',gifts[2].open===1&&gifts[2].img.style.visibility==='visible'&&gifts[2].shell.style.opacity==='0');
 mode(0);for(let i=0;i<100;i++)renderGifts(17+i/60,cameraAt(17,false),true);check('gather closes photo back to sphere',gifts.every(g=>g.open===0&&g.img.style.visibility==='hidden'));
 qaOutput.textContent=JSON.stringify({results,diagnostics:window.__treeDiagnostics()},null,2);window.__regressionResults=results;
});
</script>'''
(out/'regression.html').write_text(s.replace('</body>',harness+'</body>'))
