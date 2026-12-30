const palette=[
 {id:"red",name:"Красный",hex:"#ff3b4e"},{id:"blue",name:"Синий",hex:"#168cff"},
 {id:"green",name:"Зелёный",hex:"#00b878"},{id:"purple",name:"Фиолетовый",hex:"#963cff"},
 {id:"yellow",name:"Жёлтый",hex:"#ffc400"},{id:"pink",name:"Розовый",hex:"#ff4fa3"}
];
const $=id=>document.getElementById(id);
let level=+(localStorage.getItem("cs_level")||1),coins=+(localStorage.getItem("cs_coins")||0),rows=[],buses=[],history=[],selectedBus=null;
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function rand(a,b){return Math.floor(Math.random()*(b-a+1))+a}
function snapshot(){history.push(JSON.stringify({rows,buses,coins}));if(history.length>30)history.shift()}
function setup(){
 const rowCount=Math.min(2+Math.floor((level-1)/2),5), colorCount=Math.min(3+Math.floor((level-1)/3),5);
 const colors=shuffle(palette).slice(0,colorCount);
 rows=[];buses=[];selectedBus=null;
 // Build rows with 4-6 passengers and independent buses with capacities 1-5.
 // Each bus has enough same-colour passengers in the complete queue to fill it.
 const totalRows=[];
 for(let r=0;r<rowCount;r++){
   const size=Math.min(4+Math.floor(level/3)+rand(0,1),6);
   let ids=shuffle(colors.map(c=>c.id));
   while(ids.length<size)ids.push(colors[rand(0,colors.length-1)].id);
   ids=shuffle(ids).slice(0,size);
   rows.push(ids.map((color,i)=>({id:`${r}-${i}`,color,alive:true})));
 }
 const totals={};rows.flat().forEach(p=>totals[p.color]=(totals[p.color]||0)+1);
 Object.entries(totals).forEach(([color,count])=>{
   let remaining=count;
   while(remaining>0){const cap=Math.min(rand(1,5),remaining);buses.push({id:`${color}-${buses.length}`,color,capacity:cap,load:0,lane:rand(0,3),depth:0});remaining-=cap}
 });
 // Distribute buses in four lanes. Stack depth means upper buses are blocked
 // until all buses below them leave.
 buses=shuffle(buses);
 const laneStacks=[[],[],[],[]];
 buses.forEach((b,i)=>laneStacks[i%4].push(b));
 buses=laneStacks.flatMap((stack,lane)=>stack.map((b,depth)=>({...b,lane,depth})));
 history=[];render();
 $("help").textContent="Нажми на свободный автобус — увидишь, какие пассажиры могут в него сесть.";
}
function isAvailable(bus){return !buses.some(x=>x.lane===bus.lane&&x.depth<bus.depth)}
function frontPassengers(){return rows.length?rows[0].filter(p=>p.alive):[]}
function preview(bus){
 const available=frontPassengers().filter(p=>p.color===bus.color);
 return available.slice(0,Math.max(0,bus.capacity-bus.load));
}
function render(){
 $("level").textContent=level;$("coins").textContent=coins;
 const total=rows.flat().length,done=rows.flat().filter(p=>!p.alive).length;
 $("bar").style.width=(done/Math.max(1,total)*100)+"%";$("counter").textContent=`${done} / ${total} рассажено`;
 const maxDepth=Math.max(0,...buses.map(b=>b.depth)),visible=[];
 for(let d=maxDepth;d>=0;d--)for(let lane=0;lane<4;lane++){const b=buses.find(x=>x.lane===lane&&x.depth===d);if(b)visible.push(b)}
 $("buses").innerHTML=visible.map(b=>{
   const open=isAvailable(b),chosen=selectedBus===b.id,remaining=b.capacity-b.load;
   return `<button class="bus ${open?"available":"blocked"} ${chosen?"chosen":""}" data-bus="${b.id}" style="--c:${palette.find(c=>c.id===b.color).hex};--length:${b.capacity}" ${open?"":"disabled"} aria-label="${palette.find(c=>c.id===b.color).name}, ${b.load} из ${b.capacity} мест">
   <div class="windows">${Array.from({length:b.capacity},(_,i)=>`<i class="${i<b.load?"occupied":""}"></i>`).join("")}</div>
   <b>${open?"ВЫЕЗД":"ЗАКРЫТ"}</b><em>${b.load}/${b.capacity}</em></button>`}).join("");
 const selected=buses.find(b=>b.id===selectedBus),targets=selected?preview(selected).map(p=>p.id):[];
 $("queue").innerHTML=rows.map((row,i)=>`<div class="passrow ${i===0?"front":""}">${row.map(p=>`<div class="person ${p.alive?"":"empty"} ${targets.includes(p.id)?"target":""} ${selected&&p.alive&&p.color!==selected.color?"dim":""}" style="--shirt:${palette.find(c=>c.id===p.color).hex}"><span class="face">•‿•</span>${targets.includes(p.id)?'<span class="arrow">↓</span>':""}</div>`).join("")}</div>`).join("");
 document.querySelectorAll("[data-bus]").forEach(el=>el.onclick=()=>tapBus(el.dataset.bus));
 $("undo").disabled=!history.length;
}
function tapBus(id){
 const bus=buses.find(b=>b.id===id);if(!bus||!isAvailable(bus))return;
 if(selectedBus!==id){selectedBus=id;const group=preview(bus);$("help").textContent=group.length?`Подсветил ${group.length} пассажир(а): они сядут в этот автобус. Нажми ещё раз, чтобы посадить.`:"В первом ряду сейчас нет пассажиров этого цвета. Выбери другой автобус.";render();return}
 const group=preview(bus);
 if(!group.length){$("help").textContent="Нет подходящих пассажиров в первом ряду. Выбери другой автобус.";selectedBus=null;render();return}
 snapshot();group.forEach(p=>p.alive=false);bus.load+=group.length;
 const full=bus.load>=bus.capacity;
 if(full){buses=buses.filter(b=>b.id!==id);coins+=bus.capacity;localStorage.setItem("cs_coins",coins)}
 while(rows.length&&rows[0].every(p=>!p.alive))rows.shift();
 selectedBus=null;
 $("help").textContent=full?`Автобус заполнен (${bus.capacity}/${bus.capacity}) и уехал. Путь свободен!`:`В автобусе ${bus.load}/${bus.capacity} мест. Он ждёт пассажиров этого цвета из следующих рядов.`;
 render();
 if(!rows.length&&buses.length===0)setTimeout(win,300);
 else if(!rows.length&&buses.some(b=>b.load<b.capacity))setTimeout(()=>finish(false),300);
}
function restore(){if(!history.length)return;const s=JSON.parse(history.pop());rows=s.rows;buses=s.buses;coins=s.coins;selectedBus=null;render();$("help").textContent="Ход отменён."}
function finish(won){$("emoji").textContent=won?"🎉":"🚌";$("resultTitle").textContent=won?"Остановка свободна!":"Пробка на остановке";$("resultText").textContent=won?"Все автобусы заполнены и уехали. Отличная работа!":"Пассажиры закончились, но некоторые автобусы не заполнились. Попробуй другую последовательность."; $("continue").textContent=won?"Следующий уровень":"Повторить";$("modal").classList.remove("hidden");$("continue").onclick=()=>{$("modal").classList.add("hidden");if(won){level++;localStorage.setItem("cs_level",level)}setup()}}
function win(){finish(true)}
$("undo").onclick=restore;$("restart").onclick=()=>setup();
$("hint").onclick=()=>{const open=buses.filter(isAvailable);const candidate=open.find(b=>preview(b).length);$("help").textContent=candidate?`Подсказка: автобус ${palette.find(c=>c.id===candidate.color).name}, сейчас можно посадить ${preview(candidate).length}.`:"Подходящего свободного автобуса пока нет."};
setup();