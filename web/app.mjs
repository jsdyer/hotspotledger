import {sitesForBird,songIndex,pair,validate,filterRows,windowRows,summarize,toCSV,importText} from './model.mjs';
const $=s=>document.querySelector(s);let published=null,snapshot=null,data=null,local=false,visible=[];
const text=(tag,value,cls)=>{const e=document.createElement(tag);e.textContent=value;if(cls)e.className=cls;return e;};
function sourceLink(href,label){const a=text('a',label);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a;}
const sides=['west','east'];
let songs=null;
async function loadSongs(){
  try{
    const response=await fetch('../dawnchorus/data/species.json',{referrerPolicy:'no-referrer'});
    if(!response.ok)return;
    songs=songIndex(await response.json());
    if(songs?.names.size&&!local)render();
  }catch{/* The observation ledger also works without the optional audio index. */}
}
function listenLink(row){
  const target=new URL('../dawnchorus/',location.href);
  target.search=new URLSearchParams({bird:row.scientific_name,both:'0',
    a:$('#west-site').value,b:$('#east-site').value});
  target.hash='comparison-heading';
  const link=text('a','Hear this species →','listen-link');
  link.setAttribute('aria-label','Hear this species in Dawn Chorus · '+row.name);
  link.href=target.href;
  return link;
}
function clearBird(){
  if(local)return;
  const url=new URL(location.href);
  if(url.searchParams.has('bird')){
    url.searchParams.delete('bird');
    history.replaceState(null,'',url);
  }
}
const label=s=>s.label||s.name||s.key;
function choose(left,right,update=false){
  data=pair(snapshot,left,right);
  const notes=[];
  for(const [i,side] of sides.entries()){
    const site=data.sites[i],selected=i?right:left,other=i?left:right;
    const select=$('#'+side+'-site');
    select.replaceChildren(...snapshot.sites.map(s=>{
      const region=s.region?.slice(3);
      const opt=new Option((region?region+' · ':'')+label(s),s.key);
      opt.selected=s.key===selected;opt.disabled=s.key===other;return opt;
    }));
    select.disabled=snapshot.sites.length===2;
    const place=site.city||({west:'Richmond',east:'Eastern Passage'})[selected];
    $('#'+side+'-place').textContent=site.province?[place,site.province].filter(Boolean).join(', '):'';
    $('#'+side+'-heading').textContent=label(site);
    $('#scope option[value='+side+']').textContent='Only at '+label(site);
    if(!data.records.some(r=>r[side]))notes.push('No reports returned for '+label(site)+' in this capture.');
  }
  if(snapshot.sites.length===2)notes.push('This capture contains only these two hotspots.');
  $('#pair-note').textContent=notes.join(' ');
  if(update&&!local){
    const url=new URL(location.href);
    url.searchParams.set('a',left);url.searchParams.set('b',right);
    history.replaceState(null,'',url);
  }
  render();
}
function openSnapshot(value,isLocal){
  snapshot=value;local=isLocal;resetFilters();
  const q=new URLSearchParams(location.search),a=q.get('a'),b=q.get('b');
  const bird=local?'':(q.get('bird')||'').trim().slice(0,120);
  if(bird)$('#query').value=bird;
  if(!local&&a!==b&&[a,b].every(k=>snapshot.sites.some(s=>s.key===k)))choose(a,b);
  else if(local&&Array.isArray(value.selected)&&value.selected.length===2&&value.selected[0]!==value.selected[1]&&value.selected.every(k=>snapshot.sites.some(s=>s.key===k)))choose(...value.selected);
  else choose(...sitesForBird(snapshot,bird));
  if(bird&&location.hash==='#ledger-title')$('#ledger-title').scrollIntoView({block:'start'});
}
for(const side of sides)$('#'+side+'-site').addEventListener('change',()=>choose($('#west-site').value,$('#east-site').value,true));
function render(){
  if(!data)return;const opts={days:$('#days').value,query:$('#query').value,scope:$('#scope').value,sort:$('#sort').value};visible=filterRows(data,opts);const sums=summarize(windowRows(data,Number(opts.days)));const ready=data.status==='ready';
  const canListen=Boolean(!local&&ready&&songs?.names.size);
  $('#listening').hidden=!canListen;
  if(canListen){
    const withSongs=visible.filter(r=>songs.names.has(r.scientific_name));
    $('#song-count').textContent='Only birds with recordings ('+withSongs.length+')';
    $('#song-date').textContent='Checked '+songs.day+'.';
    if($('#songs-only').checked)visible=withSongs;
  }
  for(const side of ['west','east']){const site=data.sites.find(s=>s.key===side);$('#'+side+'-total').textContent=ready?sums[side]:'—';$('#'+side+'-name').textContent=site?.name||'Exact hotspot not supplied';const link=$('#'+side+'-link');link.href=/^https:\/\/ebird\.org\/hotspot\/L\d+$/.test(site?.url)?site.url:'https://ebird.org/hotspots';}
  $('#shared-total').textContent=ready?sums.shared:'—';$('#notable-total').textContent=ready?sums.notable:'—';
  $('#status').classList.toggle('ready',ready);const age=ready?(Date.now()-Date.parse(data.captured_at))/86400000:0;
  $('#status').textContent=ready?`${local?'LOCAL FILE · ':''}${age>2?'OLDER CAPTURE · ':''}Captured ${new Date(data.captured_at).toLocaleString(undefined,{timeZone:'UTC'})} UTC · ${data.records.length} species in this pair before filtering. ${local?'Local file provenance has not been verified.':age>2?'Use the source links for newer reports.':'The latest saved capture; this page does not call eBird.'}`:'Awaiting the first eBird capture. No source observations have been saved yet. You can open a previous Hotspot Ledger file below.';
  $('#result-count').textContent=ready?`${visible.length} species in this view · ${Number(opts.days)===30?"full 30-day source feed":"last "+opts.days+" calendar dates"} · captured ${data.captured_at.slice(0,10)}`:'No source capture available';
  $('#rows').replaceChildren();for(const r of visible){const tr=document.createElement('tr'),name=document.createElement('td');name.append(text('strong',r.name),text('em',r.scientific_name));
    if(canListen&&songs.names.has(r.scientific_name))name.append(listenLink(r));
    tr.append(name);
    for(const side of ['west','east']){const td=document.createElement('td'),o=r[side];if(o){td.append(text('span',o.date,'date'),text('span',o.count===null?'Count not supplied':`${o.count.toLocaleString()} ${o.count===1?'bird':'birds'} on checklist`,'count'),sourceLink(o.checklist,'View checklist ↗'));if(o.notable)td.append(text('span','Notable','badge notable'));}else td.append(text('span','Not reported in this window','absent'));tr.append(td);}
    const status=document.createElement('td');status.append(text('span',r.west&&r.east?'Both sites':label(data.sites[r.west?0:1])+' only','badge'));tr.append(status);$('#rows').append(tr);
  }
  $('#empty').hidden=visible.length>0;$('#empty-title').textContent=ready?'No species match this view.':'Waiting for the first field notes.';$('#empty-copy').textContent=ready?'Try another comparison, widen the date window, or clear your search. No returned report does not prove that a bird was absent.':'The scheduled collector will save the first real eBird snapshot after its repository credential is configured. There are no simulated bird reports in this view.';
  $('#export-csv').disabled=!ready||!visible.length;$('#export-json').disabled=!ready;$('#captured').textContent=ready?data.captured_at:'Not collected yet';$('#coverage').textContent=data.coverage||'Local comparison file';$('#restore').hidden=!local;
  $('#source-list').replaceChildren();for(const s of data.sources||[]){if(!/^https:\/\/(api\.ebird\.org|documenter\.getpostman\.com)\//.test(s.url))continue;const li=document.createElement('li');li.append(sourceLink(s.url,s.url.replace('https://api.ebird.org/v2/','')));if(s.rows!==undefined)li.append(text('span',` · ${s.rows} source rows`));$('#source-list').append(li);}
}
// The descendant button with id=reset shadows HTMLFormElement.reset.
function resetFilters(){HTMLFormElement.prototype.reset.call($('#filters'));}
function download(name,content,type){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('#filters').addEventListener('submit',e=>e.preventDefault());for(const id of ['query','days','scope','sort'])$('#'+id).addEventListener('input',render);
$('#songs-only').addEventListener('change',render);
$('#query').addEventListener('input',clearBird);
$('#reset').addEventListener('click',()=>{clearBird();resetFilters();render();});
$('#export-csv').addEventListener('click',()=>download('hotspotledger-view.csv',toCSV(visible,data),'text/csv;charset=utf-8'));
$('#export-json').addEventListener('click',()=>download('hotspotledger-snapshot.json',JSON.stringify({...snapshot,selected:data.sites.map((_,i)=>$('#'+sides[i]+'-site').value)},null,2),'application/json'));
$('#import-file').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>5_000_000)throw Error('Choose a file smaller than 5 MB.');const candidate=importText(await file.text(),file.name,published);openSnapshot(candidate,true);$('#import-status').textContent=`Opened ${file.name} locally. Nothing was uploaded.`;render();}catch(error){$('#import-status').textContent='Could not open file: '+error.message;}e.target.value='';});
$('#restore').addEventListener('click',()=>{openSnapshot(published,false);$('#import-status').textContent='Restored the published capture.';render();});
try{const response=await fetch('./data/current.json');if(!response.ok)throw Error('Saved data could not be loaded.');published=validate(await response.json());openSnapshot(published,false);loadSongs();const h=await fetch('./data/history.json');const history=await h.json();if(!history.length)$('#history-list').append(text('li','No successful captures yet.'));for(const entry of history.slice(-12).reverse()){if(!/^archive\/[A-Za-z0-9.-]+\.json$/.test(entry.file))continue;const li=document.createElement('li');li.append(sourceLink('./'+entry.file,`${entry.captured_at.slice(0,10)} · ${entry.count} species`));$('#history-list').append(li);}}catch(error){$('#status').textContent='The saved capture could not be loaded. Reload the page or use the source links below.';$('#result-count').textContent='Data unavailable';$('#empty').hidden=false;$('#empty-copy').textContent=error.message;}
