const $ = s => document.querySelector(s)
const all = s => [...document.querySelectorAll(s)]
const months = [['Июнь',92,9],['Июль',127,14],['Август',176,18]]

const nf = new Intl.NumberFormat('ru-RU',{maximumFractionDigits:1})

const pressed = (buttons,i) => buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
const chart = $('#chart')
chart.innerHTML = [0,50,100,150,200].map(n=>'<div class="gridline" style="bottom:'+n/2+'%"><span>'+n+'</span></div>').join('')
months.forEach(([month,w,h],i)=>{
  const button = document.createElement('button')
  button.textContent = month
  $('.months').append(button)
  const group = document.createElement('button')
  group.className='group'
  group.setAttribute('aria-label',month+' в среднем за день. Тёплые контакты — '+w+', горячие заявки — '+h)
  group.innerHTML = [w,h].map((n,j)=>'<span class="column '+(j?'hot':'')+'" style="height:'+n/2+'%"><span>'+n+'</span></span>').join('')+'<span class="month">'+month+'</span>'
  chart.append(group)
  button.onclick = group.onclick = ()=>select(i)
})
function select(i){
  pressed(all('.months button'),i)
  pressed(all('.group'),i)
  ;['warm','hot'].forEach((key,j)=>{
    const value=months[i][j+1]
    $('#'+key).textContent=value
    $('#'+key+'Change').textContent=i?'↗ '+nf.format(100*(value/months[0][j+1]-1))+'%':''
  })
  $('#basis').textContent=i?'Рост к июню':'Базовый месяц'
}
select(2)

// Keep the control outside the chart's contour, including at fractional widths.
function contour(section){
  const w=section.clientWidth, h=section.clientHeight, r=26
  const picker=section.querySelector('.tabs,.expand')
  const cut = getComputedStyle(picker).position==='absolute'
  const x = w-picker.offsetWidth-10, y=picker.offsetHeight+10
  const edge = cut ? 'H'+(x-22)+'q22 0 22 22 V'+(y-30)+'q0 30 30 30 H'+(w-22)+'q22 0 22 22' : 'H'+(w-r)+'q26 0 26 26'
  section.querySelector('.surface > path').setAttribute('d','M26 0 '+edge+' V'+(h-r)+'q0 26 -26 26 H26 q-26 0 -26 -26 V26 Q0 0 26 0Z')
}
const observer=new ResizeObserver(()=>all('.cut').forEach(contour))
all('.cut,.cut .tabs').forEach(el=>observer.observe(el))

// Midnight at the top, clockwise. The arc spans four hours, not 64% of the dial.
const at = (hours,r) => [160+r*Math.sin(hours*Math.PI/12),160-r*Math.cos(hours*Math.PI/12)]
function dial(){
  const clock=$('#clock')
  let svg='<circle cx="160" cy="160" r="118" fill="none" stroke="#ffffff30" />'
  for(let i=0;i<144;i++){
    const t=i/6, active=t>=18.5 && t<=22.5
    const [x,y]=at(t,i%6?130:123), [a,b]=at(t,141)
    svg+='<line x1="'+x+'" y1="'+y+'" x2="'+a+'" y2="'+b+'" stroke="'+(active?'var(--glow)':i%6?'#ffffff65':'#ffffffdf')+'" stroke-width="'+(i%6?1.5:2.5)+'" stroke-linecap="round"/>'
  }
  for(const n of [0,6,12,18]){
    const [x,y]=at(n,99)
    svg+='<text x="'+x+'" y="'+(y+5)+'" font-size="13" fill="#ffffffe5" text-anchor="middle">'+String(n).padStart(2,'0')+'</text>'
  }
  const ends = [18.5,22.5].map(t=>at(t,118))
  svg+='<path d="M'+ends[0]+' A118 118 0 0 1 '+ends[1]+'" fill="none" stroke="var(--glow)" stroke-width="9"/>'
  for(const [x,y] of ends) svg+='<circle cx="'+x+'" cy="'+y+'" r="7" stroke="white" fill="var(--blue)" stroke-width="3"/>'
  clock.innerHTML=svg
}
dial()

// Each vertical section of the funnel measures the share of the initial 100.
const sources = [[100,64,18,7],[100,82,61,43]]
const funnelButtons = all('#funnel .tabs button')
const ribbon = $('#ribbon')
const segments = all('.segments button')
const tip = $('.stepInfo')
const stepDetails = []
function hideStep(){
  tip.hidden=true
  segments.forEach(button=>button.setAttribute('aria-expanded','false'))
}
function showStep(button){
  const index=segments.indexOf(button)
  stepDetails[index].forEach((line,i)=>tip.children[i].textContent=line)
  tip.style.setProperty('--pos',(index+1)*25+'%')
  segments.forEach(el=>el.setAttribute('aria-expanded',el===button))
  tip.hidden=false
}
segments.forEach(button=>{
  button.onpointerenter=e=>{if(e.pointerType==='mouse')showStep(button)}
  button.onfocus=()=>{if(button.matches(':focus-visible'))showStep(button)}
  button.onblur=hideStep
  button.onclick=e=>{
    if(e.pointerType==='touch' && button.getAttribute('aria-expanded')==='true')hideStep()
    else showStep(button)
  }
})
$('.segments').onpointerleave=e=>{if(e.pointerType==='mouse')hideStep()}
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideStep()})
document.addEventListener('pointerdown',e=>{if(!tip.hidden && !e.target.closest('.segments'))hideStep()})
function switchFunnel(index){
  const values=sources[index]
  hideStep()
  const titles=[index?'Заявка → Диалог':'Контакт → Диалог','Диалог → Заказ или взнос','Заказ или взнос → Полная оплата']
  segments.forEach((button,j)=>{
    const from=values[j], to=values[j+1], lost=from-to
    const percent=n=>nf.format(100*n/from)+'%'
    button.querySelector('span').textContent=percent(to)
    stepDetails[j]=[titles[j],'Перешли '+to+' из '+from+' ('+percent(to)+')','Не перешли '+lost+' из '+from+' ('+percent(lost)+')']
    button.setAttribute('aria-label',stepDetails[j].join('. '))
  })
  pressed(funnelButtons,index)
  $('#rate').textContent=values[3]
  $('#incoming').textContent=index?'Горячие заявки':'Тёплые контакты'
  $('.river').classList.toggle('orange',index===1)
  all('.stages b').forEach((el,i)=>el.textContent=values[i])
  const coords=values.map((v,i)=>[75+i*150,77-v*.74,77+v*.74])
  const curve=(points,side)=>{
    let path=''
    for(let i=1;i<points.length;i++){
      const before=points[i-1], after=points[i], mid=(before[0]+after[0])/2
      path+=' C'+mid+' '+before[side]+' '+mid+' '+after[side]+' '+after[0]+' '+after[side]
    }
    return path
  }
  ribbon.querySelector('path').setAttribute('d','M75 3'+curve(coords,1)+' L525 '+coords[3][2]+curve([...coords].reverse(),2)+'Z')
  all('#ribbon rect').forEach((el,i)=>{
    const [x,t,b]=coords[i]
    for(const [k,v] of Object.entries({x:x-6,y:t,width:12,height:b-t,rx:3}))el.setAttribute(k,v)
  })
}
funnelButtons.forEach((b,i)=>b.onclick=()=>switchFunnel(i))
switchFunnel(1)
const peaks=all('.peakBars b').map(b=>Number(b.textContent))
all('.peakBars div').forEach((el,i)=>{
  el.style.setProperty('--amount',peaks[i]/Math.max(...peaks)*100+'%')
  if(i){
    const factor=document.createElement('span')
    factor.textContent='×'+nf.format(peaks[i]/peaks[0])
    factor.setAttribute('aria-label',factor.textContent+' к среднему за август')
    el.querySelector('b').prepend(factor)
  }
})
$('#hotPeak').textContent=nf.format(86/months[2][2])

const schedule = all('#staff .tabs button')
const range=$('#amount')
const defaultReserve=20
let reserveRate=defaultReserve
let days=5
function update(){
  pressed(schedule,days-5)
  const n=range.valueAsNumber, minutes=Math.round(48*60/n)
  const base=Math.ceil(n*7/days)
  const exactReserve=base*reserveRate/100
  const reserve=Math.ceil(exactReserve)
  const total=base+reserve
  const needed=Math.ceil(48/7)
  const gap=n*7-48
  $('#count').textContent=n
  $('#minus').disabled=n===Number(range.min)
  $('#plus').disabled=n===Number(range.max)
  range.style.setProperty('--position',(n-range.min)/(range.max-range.min)*100+'%')
  $('#hours').textContent=Math.floor(minutes/60)+' ч'+(minutes%60?' '+minutes%60+' мин':'')
  $('#usage').textContent=nf.format(4800/(7*n))+'%'
  $('#state').textContent=n<needed?'Дефицит':n===needed?'Баланс':'Резерв'
  $('#state').dataset.level=Math.sign(n-needed)
  const shortfall=needed-n
  const missing=shortfall===1?'ещё одного менеджера':'ещё '+shortfall+' менеджеров'
  const advice=gap<0
    ? ['Не хватает '+(-gap)+' ч в день.', 'Добавьте в смену '+missing+', чтобы закрыть все 48 ч.']
    : n===needed
      ? ['В смене 49 ч при потребности 48 ч.', 'Поставьте больше менеджеров на вечерний пик с 18:30 до 22:30.']
      : ['Свободно '+gap+' ч в день.', 'Направьте это время на вечерние заявки и повторные контакты.']
  const emphasis=document.createElement('b')
  emphasis.textContent=advice[0]
  $('#capacity').replaceChildren(emphasis,' '+advice[1])
  $('#headcount').textContent=total
  $('#unit').textContent=total%10===1 && total!==11?'менеджер':total%10>=2 && total%10<=4 && !(total>=12&&total<=14)?'менеджера':'менеджеров'
  $('#base').textContent=base
  $('#reserve').textContent=reserve
  $('#reserveRate').textContent=reserveRate+'%'
  $('#lessReserve').disabled=reserveRate===0
  $('#moreReserve').disabled=reserveRate===100
  $('#rounding').textContent=base+' × '+reserveRate+'% = '+exactReserve.toLocaleString('ru-RU')+
    (reserve===exactReserve?' · Всего '+base+' + '+reserve+' = '+total:' · Округляем вверх до '+reserve)
  $('#people').innerHTML=Array.from({length:total},(_,i)=>'<svg viewBox="0 0 24 32" fill="currentColor" class="'+(i>=base?'extra':'')+'"><circle cx="12" cy="7" r="6.5"/><path d="M1 30V25a11 10 0 0 1 22 0v5a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2"/></svg>').join('')
  $('#math').textContent='Отдел работает 7 дней в неделю. При вашем выборе нужно '+n+' × 7 = '+n*7+' смен в неделю. Делим на '+days+' и округляем вверх до '+base+'. Резерв '+reserveRate+'% округляем до целого человека вверх. Итого — '+total+'.'
  $('#reset').disabled=n===needed && days===5 && reserveRate===defaultReserve
}
schedule.forEach((b,i)=>b.onclick=()=>{days=i+5;update()})
$('#minus').onclick=()=>{range.stepDown();update()}
$('#plus').onclick=()=>{range.stepUp();update()}
range.oninput=update
$('#lessReserve').onclick=()=>{reserveRate-=5;update()}
$('#moreReserve').onclick=()=>{reserveRate+=5;update()}
$('#reset').onclick=()=>{days=5;range.value=7;reserveRate=defaultReserve;update()}
update()

const links=all('nav a')
function markSection(){
  const active=links.filter(link=>$(link.hash).getBoundingClientRect().top<=window.innerHeight*.32).pop() || links[0]
  for(const a of links){
    if(a===active) a.setAttribute('aria-current','location')
    else a.removeAttribute('aria-current')
  }
}
window.addEventListener('scroll',markSection,{passive:true})
markSection()
