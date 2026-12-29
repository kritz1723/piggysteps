'use strict';
const $=s=>document.querySelector(s), main=$('main'), modal=$('dialog'), key='little-wins-v1';
const iso=d=>d.toISOString().slice(0,10), today=()=>{let d=new Date();return iso(new Date(+d-d.getTimezoneOffset()*60000))}, shift=(d,i)=>iso(new Date(Date.parse(d)+86400000*i)), diff=(a,b)=>(Date.parse(a)-Date.parse(b))/86400000, weekday=d=>(new Date(d).getUTCDay()+6)%7;
const fmt=(d,o={weekday:'long',day:'numeric',month:'short'})=>new Date(d).toLocaleDateString('en-IN',{...o,timeZone:'UTC'});
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const num=n=>Number(n.toFixed(2)).toLocaleString('en-IN'), seq=n=>Array.from({length:n},(_,i)=>i);
let habits=[],day=today(),month=day.slice(0,7),page='Today',blocked=false;
try{habits=JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(habits))throw Error()}catch{habits=[];blocked=true}
function save(next){
 try{if(blocked)throw Error();localStorage.setItem(key,JSON.stringify(next))}
 catch{alert('Storage unavailable. Your change was not saved.');return}
 habits=next;modal.close();render()
}
const modes={check:'Yes or no',quantity:'Quantity · at least',time:'Duration in minutes',min:'Minimum',max:'Maximum',range:'Within a range',step:'Daily increase',total:'Reach a total by a date',avoid:'Avoid a habit',weekly:'Days per week',money:'Savings target (₹)'};
const ideas=[['Drink water','quantity',2,'litres'],['Read a book','quantity',10,'pages'],['Go for a walk','time',20,'min'],['Meditate','check'],['Sleep well','range',7,'hours',9],['Save for a trip','money',3000,'₹'],['Limit screen time','max',90,'min'],['Practise chess','weekly',3],['Skip added sugar','avoid'],['Custom habit','check']];
const colors=['#dceef8','#fbe5d4','#e2f1d2','#ebe4fa','#e0e6fa','#f9e2ec','#f6eccc','#e5eae9','#f7e2d9','#e6efdb'];
const paths=['M12 2Q5 11 5 15a7 7 0 0 0 14 0Q19 11 12 2M9 15q0 2 2 3','M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14','M13 3h.1M6 11l3-4 5 1 2 4 4 1M13 8l-2 6 5 3 1 5M11 14l-2 5-5 2','M12 20Q2 20 2 10q10 0 10 10Q22 20 22 10q-10 0-10 10M8 11q0-5 4-9 4 4 4 9','M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z','M6 5h12M6 9h12M7 5c10 0 10 9 0 9l7 7','M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2M11 18h2','M5 21h14M6 18h12l-3-7a5 5 0 1 0-6 0Z','M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M5 5l14 14','M5 12h14M12 5v14','M3 10l9-8 9 8v11h-6v-8H9v8H3Z','M3 6h18v15H3ZM7 3v5M17 3v5M3 11h18','M4 20v-6M12 20V4M20 20V9','M12 22v-8Q3 14 3 6q9 0 9 8 0-11 10-11 0 11-10 11','M3 7h5m4 0h9M3 17h10m4 0h4M8 5h4v4H8zM13 15h4v4h-4z'];
const icon=i=>'<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+paths[i]+'"/></svg>';
const tile=i=>'<i style="background:'+colors[i]+'">'+icon(i)+'</i>';
const total=h=>['total','money'].includes(h.mode), binary=h=>['weekly','check','avoid'].includes(h.mode);
const sum=(h,d)=>Object.entries(h.logs).reduce((v,[date,n])=>date<=d&&date>=h.start&&(!h.end||date<=h.end)&&n!==null?v+n:v,0);
function target(h,d){
 if(total(h))return Math.max(0,Math.ceil((h.a-sum(h,shift(d,-1)))*100/Math.max(1,diff(h.end,d)+1)-1e-7)/100);
 return h.mode==='step'?+(h.a+diff(d,h.start)*h.b).toFixed(2):h.a
}
function due(h,d){return d>=h.start&&(!h.end||d<=h.end)&&h.days.includes(weekday(d))&&(!total(h)||target(h,d)>0)}
function won(h,d){
 const v=h.logs[d];if(v==null)return false;
 if(binary(h))return v===1;
 if(h.mode==='max')return v<=h.a;
 if(h.mode==='range')return v>=h.a&&v<=h.b;
 return v>=target(h,d)
}
function weekCount(h,d){let mon=shift(d,-weekday(d));return seq(weekday(d)+1).filter(i=>won(h,shift(mon,i))).length}
const active=(h,d)=>due(h,d)&&(h.mode!=='weekly'||d in h.logs||weekday(d)===0||weekCount(h,shift(d,-1))<h.a);
function info(h,d){
 const v=h.logs[d];
 if(v===null)return 'Rest day';
 if(h.mode==='weekly')return weekCount(h,d)+' / '+h.a+' days this week';
 if(binary(h))return v===undefined?'Ready to check in':v?'Done':'Missed';
 const goal=h.mode==='range'?num(h.a)+'–'+num(h.b):(h.mode==='max'?'≤ ':'')+num(target(h,d));
 return (v===undefined?'Goal ':num(v)+' / ')+goal+' '+esc(h.unit)+(total(h)?' today · '+num(sum(h,d))+' of '+num(h.a)+' overall':'')
}
function art(n){
 let blooms=seq(9).map(i=>{
 const x=57+i*29,y=145-(i*53%85),color=['#fcac88','#fff5ca','#e2f49e','#f5bbcd'][i%4];
 return '<g transform="translate('+x+' '+y+')"><path d="M0 175Q-12 30 0 0" stroke="#b9d786" stroke-width="3" fill="none"/><path d="M-4 42Q-27 41 -29 19Q-7 21 -4 42M-4 61Q17 53 18 40Q0 39 -4 61" fill="#86b979"/>'+(i<n?seq(6).map(k=>'<ellipse cy="-11" rx="8" ry="12" fill="'+color+'" transform="rotate('+k*60+')"/>').join('')+'<circle r="8" fill="#e69342"/>':'<circle r="5" fill="#d3e893"/>')+'</g>'});
 return '<svg viewBox="0 0 320 210" aria-hidden="true"><circle cx="217" cy="82" r="64" fill="#ffd08d"/><path fill="#357665" d="M15 210Q93 53 190 116T320 70V210Z"/><path fill="#265f48" d="M0 210Q210 193 320 89V210Z"/>'+blooms.join('')+'<path fill="#113b30" d="M0 210Q85 142 212 181T320 150V210Z"/></svg>'
}
const hero=(label,title,copy,action='',n=9)=>'<section class="hero">'+art(n)+'<small>'+label+'</small><h1>'+title+'</h1><p>'+copy+'</p>'+action+'</section>';
const button=(attr,label,cls='soft')=>'<button class="'+cls+'" '+attr+'>'+label+'</button>';
const add=button('data-page="Create"','＋ New habit','primary');
function card(h,d){
 const done=won(h,d);
 return button('data-log="'+h.id+'"',tile(h.i)+'<b>'+esc(h.name)+'<small>'+info(h,d)+'</small></b><span class="round '+(done?'win':'')+'">'+(done?'✓':h.logs[d]===null?'Ⅱ':'+')+'</span>',done?'item checked':'item')
}
function dashboard(){
 if(!habits.length)return hero('Your first habit','What would you<br>like to track?','Choose a habit below or make your own.',button('data-new="9"','Create my own'))+
 '<div class="head"><h2>Habit ideas</h2></div><div class="grid ideas">'+ideas.slice(0,9).map(([name,m,a,u],i)=>button('data-new="'+i+'"',tile(i)+'<b>'+name+'<small>'+(['2 litres a day','10 pages a day','20 minutes','Daily check-in','7–9 hours','Set a savings goal','90 minutes or less','3 days a week','Daily check-in','Your own rules'][i])+'</small></b><span class="round">+</span>','item')).join('')+'</div>';
 const list=habits.filter(h=>active(h,day)),pending=list.filter(h=>h.logs[day]!==null),count=pending.filter(h=>won(h,day)).length;
 return hero(fmt(day),pending.length?count+' of '+pending.length+' done':'A day to rest',pending.length?(count===pending.length?'All scheduled habits complete.':(pending.length-count)+' left to complete.'):'No habits due.',day===today()?'':button('data-date="'+today()+'"','Back to today'),Math.ceil(count*9/(pending.length||1)))+
 '<div class="week">'+seq(7).map(i=>{const d=shift(day,i-6);return button('data-date="'+d+'"','<small>'+fmt(d,{weekday:'short'})+'</small>'+Number(d.slice(-2)),d===day?'active':'')}).join('')+'</div><div class="head"><h2>'+(day===today()?'Today’s habits':'Daily log')+'</h2>'+button('data-manage','Manage')+'</div><div class="stack">'+list.slice().sort((a,b)=>Number(won(a,day)||a.logs[day]===null)-Number(won(b,day)||b.logs[day]===null)).map(h=>card(h,day)).join('')+'</div>'
}
function calendar(){
 const first=month+'-01',last=new Date(Date.UTC(+month.slice(0,4),+month.slice(5),0)).getUTCDate();
 return '<div class="head"><h2>Calendar</h2>'+button('data-date="'+today()+'"','Today')+'</div><div class="panel"><div class="head">'+button('data-month="-1" aria-label="Previous month"','‹')+'<b>'+fmt(first,{month:'long',year:'numeric'})+'</b>'+button('data-month="1" aria-label="Next month" '+(month>=today().slice(0,7)?'disabled':''),'›')+'</div><div class="month">'+[...'MTWTFSS'].map(s=>'<small>'+s+'</small>').join('')+'<span></span>'.repeat(weekday(first))+seq(last).map(i=>{
 const d=shift(first,i),list=habits.filter(h=>active(h,d)&&h.logs[d]!==null),n=list.filter(h=>won(h,d)).length;
 return button('data-date="'+d+'" '+(d>today()?'disabled':''),(i+1)+'<small>'+(list.length&&d<=today()?n+'/'+list.length:'–')+'</small>',list.length&&n===list.length?'win':'')
 }).join('')+'</div><small>Wins / habits due · Tap a date to review your log.</small></div>'
}
function plant(n,i){
 const stage=[1,3,7,30].filter(t=>n>=t).length;
 const y=75-12*stage,color=['#e79471','#eac266','#cd839c'][i%3];
 return '<svg viewBox="0 0 150 120" width="142" aria-hidden="true"><ellipse cx="75" cy="108" rx="40" ry="5" fill="#e0e7dc"/><path d="M75 89Q68 61 75 '+y+'" stroke="#356d51" stroke-width="3" fill="none"/>'+seq(stage+1).map(j=>'<path transform="translate(73 '+(81-j*10)+') scale('+(j%2?1:-1)+' 1)" d="M0 0Q4 -19 26 -14Q19 3 0 0" fill="'+(j%2?'#599568':'#30765c')+'"/>').join('')+(stage>=2?'<g transform="translate(75 '+y+') scale('+(stage/4)+')">'+seq(7).map(j=>'<ellipse transform="rotate('+j*360/7+')" cy="-12" rx="8" ry="11" fill="'+color+'"/>').join('')+'<circle r="8" fill="#ffe79a"/></g>':'')+'<path d="M49 80H101L94 108H56Z" fill="#ba6546"/><rect x="45" y="76" width="60" height="10" rx="3" fill="#e0966c"/></svg>'
}
function summary(garden){
 const days=new Set(),cards=habits.map(h=>{
 let wins=Object.keys(h.logs).filter(d=>d<=today()&&due(h,d)&&won(h,d)).sort();
 wins.forEach(d=>days.add(d));
 let run=0;
 if(h.mode==='weekly'){
 let d=today();if(weekCount(h,d)<h.a)d=shift(d,-weekday(d)-1);
 while(d>=h.start&&weekCount(h,d)>=h.a){run++;d=shift(d,-weekday(d)-1)}
 }else{
 for(let d=h.end&&h.end<today()?h.end:today();d>=h.start;d=shift(d,-1)){
 if(!due(h,d)||h.logs[d]===null||d===today()&&h.logs[d]===undefined)continue;
 if(!won(h,d))break;run++
 }}
 const n=wins.length;
 if(garden)return '<article class="panel plant">'+plant(n,h.i)+'<b>'+esc(h.name)+'</b><small>'+n+(n===1?' win':' wins')+'</small></article>';
 const last=wins.filter(d=>d>=shift(today(),-29)).length;
 return '<article class="panel"><div class="row">'+tile(h.i)+'<b>'+esc(h.name)+'</b></div><p>'+last+(last===1?' win':' wins')+' in 30 days · '+n+' all time</p><small>Streak · '+run+(h.mode==='weekly'?(run===1?' week':' weeks'):(run===1?' scheduled day':' scheduled days'))+'</small><div class="trend" aria-label="Last 30 days">'+seq(30).map(j=>{const d=shift(today(),j-29);return '<i title="'+d+'" class="'+(wins.includes(d)?'hit':due(h,d)&&h.logs[d]!==null?'due':'off')+'"></i>'}).join('')+'</div><small>Green marks a win · Oldest first</small></article>'
 });
 return hero(garden?'My garden':'Insights',days.size+(days.size===1?' active day':' active days'),garden?'Each habit grows at 1, 3, 7 and 30 wins.':'Days with at least one win across your habits.',habits.length?'':add,Math.min(9,days.size))+'<div class="head"><h2>'+(garden?'Your plants':'Last 30 days')+'</h2>'+button('data-manage','Manage')+'</div><div class="grid">'+cards.join('')+'</div>'
}
function render(){
 $('nav').innerHTML=['Today','Calendar','Create','Insights','Garden'].map((p,i)=>button('data-page="'+p+'" aria-label="'+p+'" aria-current="'+(page===p)+'"',icon([10,11,9,12,13][i])+(i===2?'':p),i===2?'add':'')).join('');
 main.innerHTML=page==='Today'?dashboard():page==='Calendar'?calendar():summary(page==='Garden');
 if(blocked)main.insertAdjacentHTML('afterbegin','<p class="error">Device storage unavailable.</p>')
}
function show(title,html){
 modal.innerHTML='<div class="head"><h2>'+esc(title)+'</h2>'+button('data-close aria-label="Close"','✕')+'</div>'+html;
 if(!modal.open)modal.showModal();modal.scrollTop=0
}
function manage(){
 show('Manage habits','<div class="stack">'+habits.map(h=>button('data-edit="'+h.id+'"',tile(h.i)+'<b>'+esc(h.name)+'<small>'+h.start+' · '+(h.end||'Ongoing')+'</small></b>Edit','item')).join('')+add+'</div>')
}
const input=(label,id,v,min=0)=>'<label>'+label+'<input id="'+id+'" type="number" min="'+min+'" max="1000000000" required step="0.01" inputmode="decimal" value="'+v+'"></label>';
function setup(i,old){
 const [name,mode,a,unit,b]=ideas[i],h=old||{name:i===9?'':name,mode,a,unit,b,start:today(),days:seq(7),logs:{}};
 show(old?'Edit habit':'New habit','<form><label>Habit name<input required maxlength="55" placeholder="e.g. Stretch" id="name" value="'+esc(h.name)+'"></label><label>How will you track it?<select id="mode">'+Object.entries(modes).map(([k,v])=>'<option value="'+k+'" '+(k===h.mode?'selected':'')+'>'+v+'</option>').join('')+'</select></label><div id="fields"></div><div class="row"><label>Start date<input type="date" min="2000-01-01" max="2099-12-31" id="start" value="'+h.start+'" required></label><label>End date<input type="date" max="2099-12-31" id="end" value="'+(h.end||'')+'"></label></div><div id="schedule"><p>Repeat on</p><div class="chips">'+['Mo','Tu','We','Th','Fr','Sa','Su'].map((s,j)=>button('type="button" data-day="'+j+'" aria-pressed="'+h.days.includes(j)+'"',s,'')).join('')+'</div></div><p id="hint" class="note"></p><p class="error" role="alert"></p><button class="primary">'+(old?'Save changes':'Create habit')+'</button></form>'+(old?button('data-delete="'+old.id+'"','Delete habit','wide red'):''));
 const m=$('#mode'),start=$('#start'),end=$('#end');
 function fields(){
 const mode=m.value,t={mode},same=mode===h.mode;
 $('#fields').innerHTML=(mode==='weekly'?'<label>Days per week<select id="a">'+seq(7).map(j=>'<option '+(j+1===(same?h.a:3)?'selected':'')+'>'+(j+1)+'</option>').join('')+'</select></label>':binary(t)?'':input(total(t)?'Total target':mode==='range'?'Minimum':mode==='step'?'Starting amount':modes[mode], 'a',same?h.a:1,['max','range'].includes(mode)?0:.01)+(['range','step'].includes(mode)?input(mode==='range'?'Maximum':'Increase per day','b',same?h.b:2):'')+(!['time','money'].includes(mode)?'<label>Unit<input id="unit" required maxlength="18" value="'+esc(same?h.unit:'times')+'"></label>':''));
 $('#schedule').hidden=total(t)||['weekly','step'].includes(mode);
 end.required=total(t);if(end.required&&!end.value)end.value=shift(start.value||today(),29);
 $('#hint').textContent=(total(t)?'Daily pace adjusts to your remaining target. Both dates count. ':mode==='weekly'?'Weeks start on Monday. ':mode==='step'?'Target increases every calendar day. ':'')+(mode==='money'?'Only track amounts saved elsewhere. ':'')+(old?'Changes also recalculate past wins.':'')
 }
 m.onchange=fields;fields();
 $('dialog form').onsubmit=e=>{
 e.preventDefault();const t={...h,i,id:h.id||crypto.randomUUID(),name:$('#name').value.trim(),mode:m.value,a:Number($('#a')?.value||1),b:Number($('#b')?.value||0),unit:m.value==='time'?'min':m.value==='money'?'₹':$('#unit')?.value.trim()||'',start:start.value,end:end.value,days:$('#schedule').hidden?seq(7):Array.from(document.querySelectorAll('[data-day][aria-pressed=true]'),el=>+el.dataset.day)};
 const error=s=>$('.error').textContent=s;
 if(!t.name||!binary(t)&&!t.unit)return error('Enter a name and unit.');
 if(t.end&&t.end<t.start)return error('End date must be on or after the start.');
 if(!t.days.length)return error('Choose at least one weekday.');
 if(t.mode==='range'&&t.b<t.a)return error('Maximum must be at least the minimum.');
 if(old&&Object.keys(h.logs).length&&(t.mode!==h.mode||t.unit!==h.unit))return error('Create a new habit to change the tracking type or unit after logging.');
 day=today();page='Today';save(old?habits.map(x=>x===old?t:x):[...habits,t]);
 if(t.start>day||!active(t,day))manage()
 }
}
function log(h){
 const value=h.logs[day];
 show(h.name,'<small>'+fmt(day)+'</small><p>'+info(h,day)+'</p>'+(binary(h)?'<p>'+(h.mode==='avoid'?'Did you avoid it?':'Did you do it?')+'</p>'+button('data-value="1"','Yes','wide primary')+button('data-value="0"','No','wide soft'):'<form>'+input('Total for the day ('+esc(h.unit)+')','actual',value??'')+'<button class="primary">Save check-in</button></form>')+(!total(h)&&h.mode!=='weekly'?button('data-value="rest"','Take a rest day','wide soft'):'')+(value!==undefined?button('data-value="clear"','Clear entry','wide red'):'')+button('data-edit="'+h.id+'"','Edit habit','wide'));
 const record=v=>{let logs={...h.logs};if(v==='clear')delete logs[day];else logs[day]=v==='rest'?null:+v;save(habits.map(x=>x===h?{...x,logs}:x))};
 modal.querySelectorAll('[data-value]').forEach(b=>b.onclick=()=>record(b.dataset.value));
 if($('dialog form'))$('dialog form').onsubmit=e=>{e.preventDefault();record($('#actual').value)}
}
$('#options').innerHTML=icon(14);
$('#options').onclick=()=>show('Little Wins','<p>Habits stay in this browser on this device. Clearing site data removes them.</p>'+button('data-manage','Manage habits','wide primary')+button('data-export','Export my data','wide soft')+'<p class="note">To install, open your browser menu and choose Add to Home screen. On iPhone use Share in Safari.</p>');
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if('close'in d)return modal.close();
 if('day'in d)return b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');
 if(d.page==='Create')return show('Choose a habit','<div class="stack">'+[9,...seq(9)].map(i=>button('data-new="'+i+'"',tile(i)+'<b>'+ideas[i][0]+'</b>＋','item')).join('')+'</div>');
 if('new'in d)return setup(+d.new);
 if('manage'in d)return manage();
 if('export'in d){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(habits,null,2)],{type:'application/json'}));a.download='little-wins-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);return}
 const h=habits.find(x=>x.id===(d.log||d.edit||d.delete));
 if(d.log)return log(h);
 if(d.edit)return setup(h.i,h);
 if(d.delete){if(confirm('Delete '+h.name+' and all its check-ins?'))save(habits.filter(x=>x!==h));return}
 if(d.page||d.date){day=d.date||today();month=day.slice(0,7);page=d.page||'Today';window.scrollTo(0,0)}
 else if(d.month){let t=new Date(month+'-01');t.setUTCMonth(t.getUTCMonth()+Number(d.month));month=iso(t).slice(0,7)}
 else return;
 render()
});
render();
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
