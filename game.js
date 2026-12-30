const palette=[{id:"red",name:"Коралловый",hex:"#ee806e"},{id:"blue",name:"Голубой",hex:"#63a9d1"},{id:"green",name:"Мятный",hex:"#70b79a"},{id:"purple",name:"Фиолетовый",hex:"#a38bc9"},{id:"yellow",name:"Жёлтый",hex:"#e8b94f"},{id:"pink",name:"Розовый",hex:"#d982a1"}];
const $=id=>document.getElementById(id);
let level=+(localStorage.getItem("cs_level")||1),coins=+(localStorage.getItem("cs_coins")||0),rows=[],buses=[],history=[];
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function rand(min,max){return Math.floor(Math.random()*(max-min+1))+min}
function snapshot(){history.push(JSON.stringify({rows,buses,coins}));if(history.length>25)history.shift()}
function setup(){
 const rowCount=Math.min(2+Math.floor((level-1)/2),5);
 const colorCount=Math.min(3+Math.floor((level-1)/3),4);
 const available=shuffle(palette).slice(0,colorCount);
 rows=[];buses=[];
 // Four parking columns. Each column is a stack: the lowest bus is the only
 // one that can leave. Stacks are generated in passenger-row order, ensuring
 // every level has a valid solution while still requiring the player to plan.
 const laneStacks=Array.from({length:4},()=>[]);
 for(let r=0;r<rowCount;r++){
   const size=Math.min(4+Math.floor(level/3)+rand(0,1),6);
   let colors=shuffle(available.map(c=>c.id));
   while(colors.length<size) colors.push(available[rand(0,available.length-1)].id);
   colors=shuffle(colors).slice(0,size);
   rows.push(colors.map((color,i)=>({id:`${r}-${i}`,color,alive:true})));
   const counts={};colors.forEach(c=>counts[c]=(counts[c]||0)+1);
   const rowBuses=shuffle(Object.entries(counts).map(([color,capacity])=>({id:`L${r}-${color}`,row:r,color,capacity})));
   // Assign one bus of this passenger row to a distinct lane. Reuse lanes
   // across rows so later buses are physically covered by earlier ones.
   const lanes=shuffle([0,1,2,3]).slice(0,rowBuses.length);
   rowBuses.forEach((bus,i)=>laneStacks[lanes[i]].push(bus));
 }
 // Stack ordering is bottom-to-top. The row-0 bus at the bottom leaves first.
 buses=laneStacks.flatMap((stack,lane)=>stack.map((bus,depth)=>({...bus,lane,depth})));
 history=[];render();
 $("help").textContent=`${rowCount} ряда · ${rows.reduce((n,r)=>n+r.length,0)} пассажиров · автобусы перекрывают друг друга`;
}
function isAvailable(bus){return !buses.some(other=>other.lane===bus.lane&&other.depth<bus.depth)}
function render(){
 $("level").textContent=level;$("coins").textContent=coins;
 const total=rows.flat().length,done=rows.flat().filter(p=>!p.alive).length;
 $("bar").style.width=(done/total*100)+"%";$("counter").textContent=`${done} / ${total} рассажено`;
 const maxDepth=Math.max(0,...buses.map(b=>b.depth));
 const visible=[];
 for(let depth=maxDepth;depth>=0;depth--){
   for(let lane=0;lane<4;lane++){
     const bus=buses.find(b=>b.lane===lane&&b.depth===depth);
     if(bus)visible.push(bus);
   }
 }
 $("buses").innerHTML=visible.map(b=>{const open=isAvailable(b);return `<button class="bus ${open?"available":"blocked"}" data-bus="${b.id}" style="--c:${palette.find(c=>c.id===b.color).hex}" ${open?"":"disabled"}><div class="windows"><i></i><i></i><i></i></div><b>${open?"ВЫЕЗД":"ЗАКРЫТ"}</b><em>${b.capacity} МЕСТА</em></button>`}).join("");
 $("queue").innerHTML=rows.map((row,i)=>`<div class="passrow ${i===0?"front":""}">${row.map(p=>`<div class="person ${p.alive?"":"empty"}" style="--shirt:${palette.find(c=>c.id===p.color).hex}"><span class="face">•‿•</span></div>`).join("")}</div>`).join("");
 document.querySelectorAll("[data-bus]").forEach(el=>el.onclick=()=>takeBus(el.dataset.bus));
 $("undo").disabled=!history.length;
}
function takeBus(id){
 const bi=buses.findIndex(b=>b.id===id);if(bi<0)return;
 const bus=buses[bi];if(!isAvailable(bus))return;
 const front=rows[0],matching=front.filter(p=>p.alive&&p.color===bus.color);
 if(!matching.length){$("help").textContent="Автобус свободен, но в первом ряду нет пассажиров его цвета. Сначала выбери другой автобус.";return}
 if(matching.length!==bus.capacity){$("help").textContent=`В первом ряду ${matching.length} пассажира этого цвета, автобус рассчитан на ${bus.capacity}. Выбери другой.`;return}
 snapshot();matching.forEach(p=>p.alive=false);buses.splice(bi,1);
 coins+=matching.length;localStorage.setItem("cs_coins",coins);
 $("help").textContent=`Автобус отправился с ${matching.length} пассажирами. Он освободил путь следующему!`;
 while(rows.length&&rows[0].every(p=>!p.alive))rows.shift();
 render();
 if(!rows.length){setTimeout(win,300)}else if(!buses.length){setTimeout(()=>finish(false),300)}
}
function restore(){if(!history.length)return;const s=JSON.parse(history.pop());rows=s.rows;buses=s.buses;coins=s.coins;render();$("help").textContent="Ход отменён."}
function finish(won){$("emoji").textContent=won?"🎉":"🚌";$("resultTitle").textContent=won?"Остановка свободна!":"Пробка на остановке";$("resultText").textContent=won?"Все пассажиры нашли свой автобус. Отличная работа!":"Автобусы закончились. Попробуй освободить другие выезды в первую очередь."; $("continue").textContent=won?"Следующий уровень":"Повторить";$("modal").classList.remove("hidden");$("continue").onclick=()=>{$("modal").classList.add("hidden");if(won){level++;localStorage.setItem("cs_level",level)}setup()}}
function win(){finish(true)}
$("undo").onclick=restore;$("restart").onclick=()=>setup();
$("hint").onclick=()=>{const f=rows[0];if(!f)return;const counts={};f.filter(p=>p.alive).forEach(p=>counts[p.color]=(counts[p.color]||0)+1);const possible=buses.filter(isAvailable).filter(b=>counts[b.color]===b.capacity);if(possible.length){const b=possible[0];$("help").textContent=`Подсказка: сначала можно отправить свободный автобус цвета «${palette.find(x=>x.id===b.color).name}» (${b.capacity} места).`}else{$("help").textContent="Сейчас нет подходящего свободного автобуса. Отмени ход или начни уровень заново."}};
setup();