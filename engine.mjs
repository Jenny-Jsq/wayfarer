export const MODES={drive:{name:'驾车',icon:'car'},transit:{name:'公共交通',icon:'train'},walk:{name:'步行',icon:'walk'},bike:{name:'骑行',icon:'bike'}};
export const PLACES=[
 {id:'sanxingdui',name:'三星堆博物馆',lat:31.0031,lng:104.2181,area:'广汉 · 博物馆',duration:180,kind:'museum',blurb:'给古蜀文明，留一段完整的时间。'},
 {id:'dujiangyan',name:'都江堰景区',lat:31.0017,lng:103.6053,area:'都江堰 · 山水',duration:150,kind:'nature',blurb:'沿着岷江慢走，看山、水与古老的智慧。'},
 {id:'panda',name:'成都大熊猫繁育研究基地',lat:30.7398,lng:104.1455,area:'成华区 · 自然',duration:150,kind:'nature'},
 {id:'peoples',name:'人民公园',lat:30.6571,lng:104.0563,area:'青羊区 · 公园',duration:90,kind:'nature'},
 {id:'kuanzhai',name:'宽窄巷子',lat:30.6634,lng:104.0529,area:'青羊区 · 街巷',duration:90,kind:'city'},
 {id:'wuhou',name:'武侯祠',lat:30.6460,lng:104.0480,area:'武侯区 · 人文',duration:120,kind:'museum'},
 {id:'taikoo',name:'成都太古里',lat:30.6518,lng:104.0810,area:'锦江区 · 街区',duration:90,kind:'city'},
 {id:'qingcheng',name:'青城山前山',lat:30.9001,lng:103.5670,area:'都江堰 · 徒步',duration:240,kind:'nature'},
 {id:'dufu',name:'杜甫草堂',lat:30.6597,lng:104.0242,area:'青羊区 · 人文',duration:120,kind:'museum'},
 {id:'jinli',name:'锦里古街',lat:30.6456,lng:104.0494,area:'武侯区 · 街巷',duration:60,kind:'city'},
 {id:'east',name:'成都东站',lat:30.6304,lng:104.1390,area:'成华区 · 车站',duration:30,kind:'station'}
];
export const HOTELS=[{id:'hotel-center',name:'春熙路附近住宿',lat:30.6565,lng:104.0780,area:'示例住宿位置',kind:'hotel'},{id:'hotel-dujiangyan',name:'都江堰市区住宿',lat:30.9915,lng:103.6230,area:'示例住宿位置',kind:'hotel'},{id:'hotel-guanghan',name:'广汉市区住宿',lat:30.9780,lng:104.2800,area:'示例住宿位置',kind:'hotel'}];
export const clone=x=>JSON.parse(JSON.stringify(x));
export const uid=()=>globalThis.crypto?.randomUUID?.()||('id-'+Date.now()+'-'+Math.random().toString(36).slice(2));
const stop=(place,duration)=>({id:uid(),place,duration,fixed:'',close:'',overrides:{}});
export function initialTrip(){return migrateTrip({version:1,title:'成都与山野',date:'2026-11-06',places:clone(PLACES),hotels:clone(HOTELS),lodgings:['hotel-center','hotel-center','hotel-center','hotel-center'],days:[{id:uid(),label:'古蜀与山水',start:'08:30',mode:'drive',meal:60,buffer:10,stops:[stop('sanxingdui',180),stop('dujiangyan',150)],legs:{}},{id:uid(),label:'城市慢下来',start:'09:00',mode:'drive',meal:60,buffer:10,stops:[stop('panda',150),stop('peoples',90)],legs:{}},{id:uid(),label:'街巷里的成都',start:'09:30',mode:'walk',meal:60,buffer:5,stops:[stop('wuhou',120),stop('jinli',60),stop('taikoo',90)],legs:{}}]});}

export function migrateTrip(input){
 const x=clone(input);if(!x||![1,2].includes(x.version))return x;
 if(x.version===1&&Array.isArray(x.days)&&Array.isArray(x.lodgings)){
  x.days.forEach((d,i)=>{const nodes=['hotel:'+x.lodgings[i],...(d.stops||[]).map(s=>s.id),'hotel:'+x.lodgings[i+1]];d.legs=d.legs||{};for(let j=0;j<nodes.length-1;j++){const key=nodes[j]+'>'+nodes[j+1];d.legs[key]={mode:d.mode||'drive',buffer:d.buffer??10,...d.legs[key]};}delete d.mode;delete d.buffer;});
  x.version=2;
 }
 delete x.season;delete x.assumptions;return x;
}
export const mealStopId=d=>d.stops.some(s=>s.id===d.mealAfter)?d.mealAfter:d.stops[0]?.id;

export function timeValue(v){const [h,m]=v.split(':').map(Number);return h*60+m;}
export function clockTime(n){const day=Math.floor(n/1440);n=((Math.round(n)%1440)+1440)%1440;return `${day===1?'次日 ':day>1?`第${day+1}天 `:''}${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;}
export function durationText(n){n=Math.round(n);return n>=60?`${Math.floor(n/60)}小时${n%60?`${n%60}分`:''}`:`${n}分钟`;}
export function distance(a,b){const rad=Math.PI/180;const dlat=(b.lat-a.lat)*rad,dlng=(b.lng-a.lng)*rad;const v=Math.sin(dlat/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dlng/2)**2;return 6371*2*Math.atan2(Math.sqrt(v),Math.sqrt(Math.max(0,1-v)));}
export const routeKey=(a,b)=>`${a.lng.toFixed(5)},${a.lat.toFixed(5)};${b.lng.toFixed(5)},${b.lat.toFixed(5)}`;
export function tripPlaces(trip){return Object.fromEntries([...trip.places,...trip.hotels].map(p=>[p.id,p]));}
export function calculateDay(trip,index,cache={}){
 const d=trip.days[index],places=tripPlaces(trip);let t=timeValue(d.start),previous=places[trip.lodgings[index]],previousId='hotel:'+previous.id;
 const events=[],legs=[],visits=[],warnings=[];let driving=0,walking=0,cycling=0,visitTime=0,queueTime=0,restTime=0,bufferTime=0,totalDistance=0;
 const append=(type,minutes,extra={})=>{if(!minutes)return;const e={type,start:t,end:t+minutes,minutes,...extra};events.push(e);t+=minutes;return e;};
 const move=(target,targetId)=>{const key=previousId+'>'+targetId,override=d.legs[key]||{},mode=override.mode||'drive',km=distance(previous,target),cached=cache[routeKey(previous,target)];let base,source,geometry=null,dist=km;
  if(override.minutes!==undefined&&override.minutes!==null&&override.minutes!==''){base=Number(override.minutes);source='手动设定';}
  else if(km<0.03){base=0;source='同一地点';}
  else if(mode==='drive'&&cached){base=Math.ceil(cached.duration/60);dist=cached.distance/1000;source='道路估算 · 非实时';geometry=cached.geometry;}
  else {base=mode==='walk'?Math.ceil(km*1.25/4.5*60):mode==='bike'?Math.ceil(km*1.3/15*60):mode==='transit'?Math.ceil(km*1.4/28*60+25):Math.ceil(km*1.3/(km>15?50:24)*60+8);source=mode==='drive'?'距离粗估 · 待查道路':mode==='transit'?'公交假设 · 非班次查询':mode==='bike'?'骑行粗估 · 非骑行路线':'步行粗估 · 非步道路线';}
  if(mode==='drive'&&cached){geometry=cached.geometry;dist=cached.distance/1000;}
  const extra=base>0?(override.buffer??10):0,minutes=base+extra;
  const leg={key,from:previous,to:target,mode,base,minutes,buffer:extra,source,geometry,distance:dist,start:t,end:t+minutes};legs.push(leg);append('travel',minutes,{label:MODES[mode].name,leg});driving+=minutes;bufferTime+=extra;totalDistance+=dist;if(mode==='walk')walking+=base;if(mode==='bike')cycling+=base;
  if(mode==='walk'&&base>90)warnings.push({type:'walk',text:`前往${target.name}预计步行${durationText(base)}，可以尝试更换交通方式。`});previous=target;previousId=targetId;return leg;
 };
 d.stops.forEach((s,i)=>{const p=places[s.place];move(p,s.id);if(s.fixed){const fixed=timeValue(s.fixed);if(t>fixed)warnings.push({type:'fixed',text:`${p.name}晚于设定预约时间 ${s.fixed} 约${Math.ceil(t-fixed)}分钟。`});else if(t<fixed){const wait=fixed-t;append('break',wait,{label:'等候预约',stopId:s.id});restTime+=wait;}}
 const arrival=t;append('visit',s.duration,{label:p.name,stopId:s.id,place:p});visitTime+=s.duration;visits.push({stop:s,place:p,start:arrival,end:t});if(s.close&&t>timeValue(s.close))warnings.push({type:'close',text:`${p.name}结束时间超过你设定的离场时间 ${s.close}。`});
 if(s.id===mealStopId(d)&&d.meal){append('break',d.meal,{label:'午餐与休息',stopId:s.id});restTime+=d.meal;}
 });
 if(d.stops.length||trip.lodgings[index]!==trip.lodgings[index+1])move(places[trip.lodgings[index+1]],'hotel:'+trip.lodgings[index+1]);
 const total=t-timeValue(d.start);if(driving>180)warnings.push({type:'travel',text:`今天有${durationText(driving)}在路上。试着把一个远处的景点移到另一天。`});if(t>21*60)warnings.push({type:'late',text:`预计 ${clockTime(t)} 才回到住宿，建议减少安排或提前出发。`});if(total>600)warnings.push({type:'long',text:`从出发到返回共${durationText(total)}，这一天比较充实。`});
 return {events,legs,visits,start:timeValue(d.start),end:t,total,travel:driving,walk:walking,bike:cycling,visit:visitTime,queue:queueTime,rest:restTime,buffer:bufferTime,distance:totalDistance,warnings};
}
export function validateTrip(x){
 const fail=()=>{throw new Error('行程文件格式不正确，或包含超出范围的数据。');};
 const number=(n,a,b)=>typeof n==='number'&&Number.isFinite(n)&&n>=a&&n<=b;
 const str=(s,n=100)=>typeof s==='string'&&s.length>0&&s.length<=n;
 const safeId=s=>str(s)&&/^[A-Za-z0-9_:-]+$/.test(s);
 const time=s=>typeof s==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s);
 if(!x||x.version!==2||!str(x.title)||!/^\d{4}-\d{2}-\d{2}$/.test(x.date)||isNaN(Date.parse(x.date+'T12:00:00'))||!Array.isArray(x.days)||x.days.length<1||x.days.length>10||!Array.isArray(x.places)||x.places.length>200||!Array.isArray(x.hotels)||!x.hotels.length||x.hotels.length>100||!Array.isArray(x.lodgings)||x.lodgings.length!==x.days.length+1)fail();
 const ids=new Set();for(const p of [...x.places,...x.hotels]){if(!p||!safeId(p.id)||ids.has(p.id)||!str(p.name)||!number(p.lat,-85,85)||!number(p.lng,-180,180)||!['museum','nature','city','station','hotel'].includes(p.kind))fail();ids.add(p.id);}
 if(x.lodgings.some(id=>!x.hotels.find(h=>h.id===id)))fail();
 const stopIds=new Set(),dayIds=new Set();for(const d of x.days){if(!safeId(d.id)||dayIds.has(d.id)||!str(d.label)||!time(d.start)||!number(d.meal,0,360)||!Array.isArray(d.stops)||d.stops.length>25||!d.legs||typeof d.legs!=='object'||Array.isArray(d.legs))fail();dayIds.add(d.id);for(const s of d.stops){if(!safeId(s.id)||stopIds.has(s.id)||!x.places.find(p=>p.id===s.place)||!number(s.duration,5,720)||(s.fixed&&!time(s.fixed))||(s.close&&!time(s.close)))fail();stopIds.add(s.id);}for(const o of Object.values(d.legs)){if(!o||typeof o!=='object'||(o.mode&&!Object.hasOwn(MODES,o.mode))||(o.buffer!==undefined&&!number(o.buffer,0,180))||(o.minutes!==undefined&&o.minutes!==null&&o.minutes!==''&&!number(o.minutes,0,2880)))fail();}}
 return x;
}
