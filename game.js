const palette=[{id:"red",name:"Коралловый",hex:"#ee806e"},{id:"blue",name:"Голубой",hex:"#63a9d1"},{id:"green",name:"Мятный",hex:"#70b79a"},{id:"purple",name:"Фиолетовый",hex:"#a38bc9"},{id:"yellow",name:"Жёлтый",hex:"#e8b94f"},{id:"pink",name:"Розовый",hex:"#d982a1"}];
const $=id=>document.getElementById(id);let level=+(localStorage.getItem("cs_level")||1),coins=+(localStorage.getItem("cs_coins")||0),rows=[],buses=[],history=[];
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function snapshot(){history.push(JSON.stringify({rows,buses,coins}));if(history.length>25)history.shift()}
function setup(){
 const n=Math.min(3+Math.floor((level-1)/2),5),rowCount=Math.min(2+Math.floor((level-1)/2),4),cs=palette.slice(0,n);
 rows=[];buses=[];
 for(let r=0;r<rowCount;r++){
  let ids=shuffle(cs.map(c=>c.id).concat(cs.slice(0,5-n).map(c=>c.id))).slice(0,5);
  rows.push(ids.map((color,i)=>({id:`${r}-${i}`,color,alive:true})));
  [...new Set(ids)].forEach(color=>buses.push({id:`b${r}-${color}`,color,capacity:ids.filter(x=>x===color).length}));
 }
 buses=shuffle(buses);history=[];render();
}
function render(){
 $("level").textContent=level;$("coins").textContent=coins;
 const total=rows.flat().length,done=rows.flat().filter(p=>!p.alive).length;
 $("bar").style.width=(done/total*100)+"%";$("counter").textContent=`${done} / ${total} рассажено`;
 $("buses").innerHTML=buses.map((b,i)=>`<button class="bus" data-bus="${b.id}" style="--c:${palette.find(c=>c.id===b.color).hex}"><div class="windows"><i></i><i></i><i></i></div><b>BUS ${i+1}</b><em>×${b.capacity}</em></button>`).join("");
 $("queue").innerHTML=rows.map((row,i)=>`<div class="passrow ${i===0?"front":""}">${row.map(p=>`<div class="person ${p.alive?"":"empty"}" style="--shirt:${palette.find(c=>c.id===p.color).hex}"><span class="face">•‿•</span></div>`).join("")}</div>`).join("");
 document.querySelectorAll("[data-bus]").forEach(el=>el.onclick=()=>takeBus(el.dataset.bus));
 $("undo").disabled=!history.length;
}
function takeBus(id){
 const bi=buses.findIndex(b=>b.id===id);if(bi<0)return;const bus=buses[bi],front=rows[0],matching=front.filter(p=>p.alive&&p.color===bus.color);
 if(!matching.length){$("help").textContent="В первом ряду нет пассажиров этого цвета. Попробуй другой автобус.";return}
 snapshot();matching.forEach(p=>p.alive=false);buses.splice(bi,1);coins+=matching.length;localStorage.setItem("cs_coins",coins);
 $("help").textContent=`Автобус забрал ${matching.length} пассажиров. Теперь выбирай следующий цвет.`;
 while(rows.length&&rows[0].every(p=>!p.alive))rows.shift();
 render();
 if(!rows.length){setTimeout(win,300)}else if(!buses.length){setTimeout(()=>finish(false),300)}
}
function restore(){if(!history.length)return;const s=JSON.parse(history.pop());rows=s.rows;buses=s.buses;coins=s.coins;render();$("help").textContent="Ход отменён."}
function finish(won){$("emoji").textContent=won?"🎉":"🚌";$("resultTitle").textContent=won?"Остановка свободна!":"Автобусы закончились";$("resultText").textContent=won?"Все пассажиры нашли свой автобус. Отличная работа!":"Похоже, для оставшихся пассажиров не осталось автобуса. Попробуй другую последовательность."; $("continue").textContent=won?"Следующий уровень":"Повторить";$("modal").classList.remove("hidden");$("continue").onclick=()=>{$("modal").classList.add("hidden");if(won){level++;localStorage.setItem("cs_level",level)}setup()}}
function win(){finish(true)}
$("undo").onclick=restore;$("restart").onclick=()=>setup();$("hint").onclick=()=>{const f=rows[0];if(!f)return;const counts={};f.filter(p=>p.alive).forEach(p=>counts[p.color]=(counts[p.color]||0)+1);const c=Object.keys(counts)[0];$("help").textContent=`Подсказка: в первом ряду есть ${counts[c]} пассажир(а) цвета «${palette.find(x=>x.id===c).name}». Найди автобус этого цвета.`};
setup();