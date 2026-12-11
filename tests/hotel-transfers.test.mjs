import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const root=new URL('../',import.meta.url),read=name=>fs.readFileSync(new URL(name,root),'utf8');
const html=read('index.html'),trip=JSON.parse(read('trip.json')),hotel=JSON.parse(read('hotel.json'));
const inline=JSON.parse(html.match(/<script id="hotel-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
assert.deepEqual(inline,hotel);
assert.equal(hotel.address,'592 Balestier Road, Singapore 329901');
assert.ok(hotel.coordinateSourceUrl.endsWith('/4302906610'));
assert.equal(hotel.distanceMethod,'straight_line');
assert.match(hotel.timeEstimateNote,/人工规划估计/);assert.match(hotel.timeEstimateNote,/未查询实时导航/);
assert.equal(hotel.transfers.length,trip.days.length);assert.equal(new Set(hotel.transfers.map(t=>t.dayNumber)).size,trip.days.length);
const app=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)?.[1];
assert.equal(typeof app,'string','the inline itinerary application is present');
new vm.Script(app);
const fn=name=>{const start=app.indexOf('function '+name+'('),end=app.indexOf('\nfunction ',start+1);assert.ok(start>=0);return app.slice(start,end<0?app.length:end)};
const nodes=new Map(),markers=[],bounds=[];
const node=id=>{if(!nodes.has(id))nodes.set(id,{textContent:'',innerHTML:'',disabled:false,classList:{toggle(){}}});return nodes.get(id)};
const context={trip,hotel,Number,URL,Set,Map,$:node,e:s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),safeUrl:s=>s||'',state:{day:1,category:'all',query:'',showRoute:false},visibleDays:()=>[trip.days[context.state.day-1]],slotsForDay:d=>d.slots,progress:{visited:new Map()},colors:{city:'#1',hike:'#2',wildlife:'#3',themepark:'#4'},pointLayer:{clearLayers(){markers.length=0}},routeLayer:{clearLayers(){}},markerIndex:new Map(),currentPoints:[],map:{fitBounds(points){bounds.push(points)}},buildMapAppLinks:()=>[],visitButtonHTML:()=>'<button>标记已看过</button>',highlightSlot(){},L:{divIcon:o=>o,marker:(coords,options)=>{const marker={coords,options,popup:'',addTo(){markers.push(this);return this},bindPopup(value){this.popup=value;return this},bindTooltip(){return this},on(){return this}};return marker}}};
vm.createContext(context);vm.runInContext(['pointsForDay','hotelTransferForDay','hotelMinutes','hotelDirections','hotelTransferSummaryHTML','hotelTransferCardHTML','renderMap','fitMap'].map(fn).join('\n'),context);
const rad=Math.PI/180;
for(const day of trip.days){
 const firstId=day.slots.find(s=>s.placeIds.length).placeIds[0],start=trip.places[firstId];
 const item=hotel.transfers.find(t=>t.dayNumber===day.dayNumber);assert.equal(item.startPlaceId,firstId);
 const a=Math.sin((start.lat-hotel.lat)*rad/2)**2+Math.cos(hotel.lat*rad)*Math.cos(start.lat*rad)*Math.sin((start.lng-hotel.lng)*rad/2)**2;
 const km=6371*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));assert.ok(Math.abs(km-item.distanceKm)<0.051,'rounded straight-line distance');
 for(const key of ['transitMinutes','taxiMinutes'])assert.ok(item[key].length===2&&item[key].every(v=>Number.isFinite(v)&&v>0)&&item[key][1]>=item[key][0]);
 const card=context.hotelTransferCardHTML(day);assert.ok(card.includes(start.name));assert.ok(card.includes(item.distanceKm.toFixed(1)+'公里'));assert.ok(card.includes('直线距离'));assert.ok(card.includes('未查询实时导航'));
 for(const mode of ['transit','driving']){const url=new URL(context.hotelDirections(start,mode));assert.equal(url.searchParams.get('api'),'1');assert.equal(url.searchParams.get('travelmode'),mode);assert.equal(url.searchParams.get('origin'),hotel.lat+','+hotel.lng);assert.equal(url.searchParams.get('destination'),start.lat+','+start.lng)}
 context.state.day=day.dayNumber;context.renderMap();
 const pins=markers.filter(m=>m.options.title===hotel.name+' · 已预订酒店');assert.equal(pins.length,1);assert.ok(!pins[0].popup.includes('标记已看过'));
 const expected=new Set(day.slots.flatMap(s=>s.placeIds));assert.equal(context.markerIndex.size,expected.size);assert.equal(context.currentPoints.length,expected.size);assert.equal(context.progress.visited.size,0);
 assert.ok(bounds.at(-1).some(p=>p[0]===hotel.lat&&p[1]===hotel.lng));
}
context.state.day='all';context.visibleDays=()=>trip.days;context.renderMap();
assert.equal(markers.filter(m=>m.options.title===hotel.name+' · 已预订酒店').length,1);assert.equal(context.markerIndex.size,new Set(trip.days.flatMap(day=>day.slots.flatMap(slot=>slot.placeIds))).size);
assert.deepEqual(trip,JSON.parse(read('trip.json')));assert.ok(!trip.places.hotel);
console.log(JSON.stringify({passed:true,days:trip.days.length,hotel:'592 Balestier Road',checks:'first-stop matching, distance rounding, estimate labels, directions URLs, per-day hotel marker and bounds, overview, unchanged attraction progress'},null,2));
