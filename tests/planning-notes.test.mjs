import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const root=new URL('../',import.meta.url);
const html=fs.readFileSync(new URL('index.html',root),'utf8');
const trip=JSON.parse(fs.readFileSync(new URL('trip.json',root),'utf8'));
const notes=JSON.parse(fs.readFileSync(new URL('planning-notes.json',root),'utf8'));
const inline=JSON.parse(html.match(/<script id="planning-notes" type="application\/json">([\s\S]*?)<\/script>/)[1]);
assert.deepEqual(inline,notes,'offline inline notes must match the maintained JSON');
assert.ok(!html.includes('出发前，留一点余地'));
assert.ok(!html.includes('日期确定后，记得这些小事'));
assert.ok(!html.includes('id="preTripCards"'));
assert.ok(!html.includes('id="checklist"'));
assert.ok(!html.includes('建议提前\' + leadDays'));
const app=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));
new vm.Script(app,{filename:'index.html'});
const code=app.slice(app.indexOf('function planningNoteDays('),app.indexOf("\n$('dayNav').addEventListener"));
const nodes=new Map(),calls=[];
const node=id=>{if(!nodes.has(id))nodes.set(id,{textContent:'',innerHTML:'',listeners:{},addEventListener(name,fn){this.listeners[name]=fn},scrollIntoView(options){calls.push(['scroll',id,options])}});return nodes.get(id)};
node('planning-notes').textContent=JSON.stringify(notes);
const context={trip,Set,Array,JSON,Number,$:node,e:s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),safeUrl:s=>{try{const u=new URL(s);return /^https?:$/.test(u.protocol)?u.href:''}catch{return ''}},selectDay:n=>calls.push(['day',n]),matchMedia:()=>({matches:true})};
vm.createContext(context);vm.runInContext(code,context);
const all=[...notes.booking,...notes.cautions],ids=new Set();
for(const item of all){
 assert.ok(!ids.has(item.id),'unique note identifiers');ids.add(item.id);
 assert.ok(item.title&&item.tag&&item.note&&item.sources.length);
 for(const id of item.placeIds)assert.ok(trip.places[id],`known place ${id}`);
 assert.ok(context.planningNoteDays(item).length,`day mapping for ${item.id}`);
 for(const source of item.sources)assert.equal(new URL(source.url).protocol,'https:');
}
assert.deepEqual([...context.planningNoteDays(notes.cautions.find(n=>n.id==='rail_corridor_daylight'))],[14,18]);
assert.deepEqual([...context.planningNoteDays(notes.cautions.find(n=>n.id==='mandai_pass_validity'))],[7,8,9]);
assert.deepEqual([...context.planningNoteDays(notes.cautions.find(n=>n.id==='c2c_route_guide'))],[11,19]);
// Textual cross-references must agree with the reordered route, alongside derived day buttons.
assert.match(trip.days.find(day=>day.dayNumber===3).tips.join(' '),/海滩和夜间演出放在Day\s*12/);
const jiggerNote=notes.cautions.find(item=>item.id==='jigger_pony_visit').note;
assert.match(jiggerNote,/接Day\s*5克拉码头/);assert.match(jiggerNote,/翌日Day\s*6/);assert.match(jiggerNote,/07:00/);assert.match(jiggerNote,/中峇鲁酿豆腐早餐/);
const relocatedNotes=[
 ['tanjong_beach_club_reservation',3,'18:45–19:45'],['tanjong_beach_club_visit',3,'18:45–19:45'],
 ['scissors_cut_vivocity_branch',4,'11:30–12:15'],['blanco_court_prawn_mee_visit',4,'14:30–15:15'],
 ['tiong_bahru_yong_tao_hu_visit',6,'07:00–07:45'],['keng_eng_kee_reservation',7,'18:15–19:45'],['keng_eng_kee_alexandra_visit',7,'18:15–19:45'],
 ['yy_kafei_dian_visit',8,'17:30–18:00'],['tan_ser_seng_geylang_visit',8,'18:45–19:45'],['chin_chin_visit',10,'12:00–13:00'],
 ['nutmeg_clove_reservation',2,'19:45–21:15'],['nutmeg_clove_visit',2,'19:45–21:15']
];
for(const [id,day,time]of relocatedNotes){const item=all.find(note=>note.id===id);assert.ok(item,'relocated note '+id);assert.deepEqual([...context.planningNoteDays(item)],[day],id);assert.ok(item.note.includes(time),'new time in '+id);}
const nutmegNote=notes.cautions.find(item=>item.id==='nutmeg_clove_visit');assert.match(nutmegNote.note,/Day\s*2/);assert.doesNotMatch(nutmegNote.note,/Day\s*16|19:00–20:30/);
assert.doesNotMatch(notes.booking.find(item=>item.id==='nutmeg_clove_reservation').note,/19:00–20:30/);
const nightSafariTip=trip.days.find(day=>day.dayNumber===9).tips.join(' ');
assert.match(nightSafariTip,/翌日Day\s*10/);assert.match(nightSafariTip,/07:30/);assert.match(nightSafariTip,/植物园/);
const eastC2c=trip.days.find(day=>day.dayNumber===19);
assert.match(eastC2c.distanceNote,/Day\s*11.*36公里/);
assert.match(eastC2c.slots[0].name,/从Day\s*11结束/);
for(const item of all)for(const [,day]of item.note.matchAll(/Day\s*(\d+)/g))assert.ok(Number(day)>=1&&Number(day)<=19,'note day stays within the nineteen-day plan: '+item.id);

context.renderPlanningNotes();
assert.ok(node('planningGroups').innerHTML.includes('需要提前预订的景点'));
assert.ok(node('planningGroups').innerHTML.includes('存在注意事项的景点'));
for(const item of all)assert.ok(node('planningGroups').innerHTML.includes(`data-planning-note="${item.id}"`));
assert.equal(node('planningNotesCount').textContent,`${notes.booking.length}项预订 · ${notes.cautions.length}项注意事项`);
assert.ok(node('planningVerified').textContent.includes(notes.verifiedAt));
node('planningGroups').listeners.click({target:{closest:()=>({dataset:{planningDay:'12'}})}});
assert.deepEqual(calls[0],['day',12]);assert.equal(calls[1][0],'scroll');assert.equal(calls[1][1],'explore');
const escaped=context.planningNoteHTML({id:'x',title:'<img src=x>',tag:'<b>',note:'<script>bad</script>',placeIds:['jewel'],sources:[{label:'unsafe',url:'javascript:alert(1)'},{label:'<link>',url:'https://example.com/'}]});
assert.ok(escaped.includes('&lt;img'));assert.ok(!escaped.includes('<script>'));assert.ok(!escaped.includes('javascript:'));assert.ok(escaped.includes('&lt;link&gt;'));
node('planning-notes').textContent='{broken';context.renderPlanningNotes();
assert.equal(node('planningNotesCount').textContent,'0项预订 · 0项注意事项');
console.log(JSON.stringify({passed:true,booking:notes.booking.length,cautions:notes.cautions.length,dayLinks:'derived from the '+trip.days.length+' undated itinerary days',checks:'data parity, removed sections, known places, reused-day mappings, group rendering, navigation, escaping and safe links',network:'none'},null,2));
