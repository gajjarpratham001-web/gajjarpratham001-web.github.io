const root=document.documentElement
const get=id=>document.getElementById(id)
const header=document.querySelector('header')
const cord=get('cord'), canvas=get('art'), pause=get('pause')
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let paused=motion.matches, flying=false
try {
  const preference=sessionStorage.getItem('pg-motion')
  if(preference)paused=preference==='off'
}catch{}
let portal
try {
  if(canvas.getContext('2d'))portal=createWaves(canvas)
}catch{}
if(!portal){
  portal={enter:done=>done(),reset(){},color(){},pause(){}}
  pause.hidden=true
}
function setPaused(value){
  paused=value
  portal.pause(paused)
  root.classList.toggle('still',paused)
  pause.title=paused?'Enable motion':'Pause animation'
  pause.setAttribute('aria-label',pause.title)
  pause.querySelector('svg').innerHTML=paused?'<path d="M6 3L17 10 6 17Z" fill="currentColor"/>':'<path d="M7 4v12M13 4v12" stroke="currentColor" stroke-width="2.6"/>'
}
setPaused(paused)
pause.onclick=()=>{
  setPaused(!paused)
  try{sessionStorage.setItem('pg-motion',paused?'off':'on')}catch{}
  get('announce').textContent=paused?'Motion paused':'Motion on. Select Enter portfolio to travel through the waves.'
}
motion.addEventListener('change',e=>{
  try{sessionStorage.removeItem('pg-motion')}catch{}
  setPaused(e.matches)
})
function switchTheme(){
  const i=(themes.indexOf(root.dataset.theme)+1)%themes.length
  root.dataset.theme=themes[i]
  try{localStorage.setItem('pg-theme',themes[i])}catch{}
  portal.color()
  get('announce').textContent=['Green','White and blue','Black and white','Purple','Gold'][i]+' theme'
}
// The button stays anchored. The handle moves in polar coordinates so the
// cord can stretch and swing independently without moving its ceiling pin.
function installCord(){
  const handle=cord.querySelector('.handle')
  const thread=cord.querySelector('path')
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
  let length=0,rest=0,angle=0,speed=0,spin=0,bend=0
  let grip=null,frame=0,last=0,pin=0,edge=0,radius=0
  const quiet=()=>paused||motion.matches

  function bounds(){
    const rect=cord.getBoundingClientRect()
    pin=rect.width/2
    edge=document.documentElement.clientWidth-rect.left-pin
    radius=handle.offsetHeight/2
    rest=rect.height-radius
    if(!length)length=rest
    update()
  }
  function constrain(){
    const limit=Math.acos(clamp((radius+3)/length,0,1))
    const right=Math.asin(clamp((edge-radius-4)/length,0,1))
    const safe=clamp(angle,-Math.min(1.16,limit),Math.min(1.16,limit,right))
    if(safe!==angle)spin*=-.25
    angle=safe
  }
  function paint(){
    constrain()
    const x=length*Math.sin(angle),y=length*Math.cos(angle)
    const bow=clamp(bend,-length*.13,length*.13)
    thread.setAttribute('d',`M${pin} -2 Q${pin+x*.5+bow} ${y*.5} ${pin+x} ${y}`)
    handle.style.transform=`translate3d(${x}px,${y}px,0) translate(-50%,-50%) rotate(${-angle*.72}rad)`
  }
  function update(){
    if(quiet()){
      if(!grip){length=rest;angle=0}
      spin=speed=bend=0
      paint()
      return
    }
    if(!frame){last=performance.now();frame=requestAnimationFrame(tick)}
  }
  function tick(now){
    frame=0
    if(quiet()){update();return}
    let dt=clamp((now-last)/1000,0,.05)
    last=now
    // Small physics steps keep the spring stable at different refresh rates.
    while(dt>0){
      const h=Math.min(dt,1/120)
      if(grip){
        const blend=1-Math.exp(-38*h)
        const dr=(grip.length-length)*blend,da=(grip.angle-angle)*blend
        speed+=(dr/h-speed)*h*19
        spin+=(da/h-spin)*h*19
        length+=dr
        angle+=da
      }else{
        speed+=(-265*(length-rest)-18*speed)*h
        spin+=(-3700*Math.sin(angle)/Math.max(length,25)-4.9*spin)*h
        length+=speed*h
        angle+=spin*h
        if(length<radius+6){length=radius+6;speed=Math.abs(speed)*.28}
      }
      bend+=(-spin*length*.047-bend)*(1-Math.exp(-13*h))
      dt-=h
    }
    const target=grip?.length??rest,rotation=grip?.angle??0
    if(Math.abs(length-target)<.07&&Math.abs(speed)<.5&&
       Math.abs(angle-rotation)<.001&&Math.abs(spin)<.009&&Math.abs(bend)<.1){
      length=target;angle=rotation;speed=spin=bend=0
    }else frame=requestAnimationFrame(tick)
    paint()
  }
  function tug(){
    if(!quiet()){
      speed=535
      spin=-1.05
      update()
    }
  }
  cord.onpointerdown=e=>{
    if(e.button!==0||grip)return
    cord.setPointerCapture(e.pointerId)
    grip={id:e.pointerId,x:e.clientX,y:e.clientY,
      startX:length*Math.sin(angle),startY:length*Math.cos(angle),length,angle,moved:false}
    speed=spin=0
  }
  cord.onpointermove=e=>{
    if(!grip||e.pointerId!==grip.id)return
    const dx=e.clientX-grip.x,dy=e.clientY-grip.y
    grip.moved ||= Math.hypot(dx,dy)>5
    const x=clamp(grip.startX+dx,-155,edge-radius-4)
    const y=Math.max(radius+6,grip.startY+dy)
    const stretch=Math.hypot(x,y)-rest
    grip.length=rest+(stretch>0?155*Math.tanh(stretch/155):stretch*.35)
    const maxTurn=Math.acos(clamp((radius+4)/grip.length,0,1))
    const right=Math.asin(clamp((edge-radius-4)/grip.length,0,1))
    grip.angle=clamp(Math.atan2(x,y),-Math.min(1.12,maxTurn),Math.min(right,maxTurn))
    if(quiet()){length=grip.length;angle=grip.angle}
    update()
  }
  function release(e){
    if(!grip||e.pointerId!==grip.id)return
    const moved=grip.moved
    grip=null
    speed=clamp(speed,-650,650)
    spin=clamp(spin,-5,5)
    if(e.type==='pointerup'){
      switchTheme()
      if(!moved)tug()
    }
    update()
  }
  cord.onpointerup=cord.onpointercancel=cord.onlostpointercapture=release
  cord.onclick=e=>{if(e.detail===0&&!grip){switchTheme();tug()}}
  bounds()
  if('ResizeObserver' in window){
    const observer=new ResizeObserver(bounds)
    observer.observe(cord)
    observer.observe(handle)
  }
  window.addEventListener('resize',bounds)
}
installCord()

const home=get('home'),inside=get('inside'),footer=get('contact')
history.scrollRestoration='manual'
function arrive(){
  document.querySelector('.logo').setAttribute('aria-label','Replay intro')
  home.hidden=true
  inside.hidden=footer.hidden=false
  root.classList.remove('flying')
  root.classList.add('entered')
  header.inert=cord.inert=home.inert=false
  window.scrollTo(0,0)
  reveal(document.querySelector('.work-header'),'translateY(12px)',0,420)
  projects.forEach((card,i)=>reveal(card,'translateY(26px) scale(.985)',60+i*80,590))
  get('projects').focus({preventScroll:true})
  flying=false
}
get('enter').onclick=()=>{
  if(flying)return
  flying=true
  if(paused){arrive();return}
  root.classList.add('flying')
  header.inert=cord.inert=home.inert=true
  // Still open the work if a device suspends canvas rendering during entry.
  const fallback=setTimeout(()=>{if(flying)arrive()},8200)
  portal.enter(()=>{clearTimeout(fallback);if(flying)arrive()})
}
function replay(e){
  e.preventDefault()
  if(flying)return
  document.querySelector('.logo').setAttribute('aria-label','Pratham Gajjar home')
  home.hidden=false
  inside.hidden=footer.hidden=true
  root.classList.remove('entered')
  window.scrollTo(0,0)
  portal.reset()
  get('enter').focus({preventScroll:true})
}
document.querySelector('.logo').onclick=replay
document.querySelector('.end a[href="#home"]').onclick=replay
const projects=[...document.querySelectorAll('.project')]
function reveal(element,from,delay=0,duration=630){
  if(paused||!element.animate)return
  element.animate([{opacity:0,transform:from},{opacity:1,transform:'none'}],
    {delay,duration,fill:'backwards',easing:'cubic-bezier(.18,.78,.2,1)'})
}
const dialog=get('screen')
projects.forEach((project,active)=>{
  // Use the stationary article bounds so tilt never changes the pointer origin.
  const poster=project.querySelector('.poster')
  const rest=()=>poster.classList.remove('tracking')
  project.addEventListener('pointermove',e=>{
    if(paused||motion.matches||e.pointerType==='touch'||dialog.open)return
    const box=project.getBoundingClientRect()
    const norm=x=>Math.max(-1,Math.min(1,2*x-1))
    const x=norm((e.clientX-box.left)/box.width)
    const y=norm((e.clientY-box.top)/box.height)
    poster.style.setProperty('--pitch',(-5.5*y).toFixed(2)+'deg')
    poster.style.setProperty('--turn',(7.5*x).toFixed(2)+'deg')
    poster.style.setProperty('--light-x',(50+45*x)+'%')
    poster.style.setProperty('--light-y',(50+45*y)+'%')
    poster.classList.add('tracking')
  })
  project.addEventListener('pointerleave',rest)
  project.addEventListener('pointercancel',rest)
  window.addEventListener('blur',rest)
  project.querySelector('.preview').onclick=()=>{
    rest()
    const img=dialog.querySelector('img')
    const title=project.querySelector('h3').textContent
    get('preview-title').textContent=title
    get('preview-live').href=project.querySelector('.launch').href
    img.src='assets/demo'+active+'.webp'
    img.alt=title+' interface'
    dialog.querySelector('.project-details').replaceChildren(project.querySelector('template').content.cloneNode(true))
    dialog.showModal()
    dialog.scrollTop=0
  }
})
dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return
  const r=dialog.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
})

const roles=get('roles')
const tablist=roles.querySelector('[role=tablist]')
const stackedLayout=matchMedia('(max-width:900px)')
function updateTabOrientation(){
  tablist.setAttribute('aria-orientation',stackedLayout.matches?'horizontal':'vertical')
}
updateTabOrientation()
stackedLayout.addEventListener('change',updateTabOrientation)
const tabs=Array.from(roles.querySelectorAll('[role=tab]'))
function selectJob(index){
  tabs.forEach((button,i)=>{
    const selected=i===index
    button.setAttribute('aria-selected',String(selected))
    button.tabIndex=selected?0:-1
    const details=get('role'+i)
    details.hidden=!selected
  })
}
document.querySelectorAll('.chapter-title').forEach(button=>{
  const content=get(button.getAttribute('aria-controls'))
  const hint=button.querySelector('.hint')
  const label=hint.textContent
  button.onclick=()=>{
    content.hidden=!content.hidden
    button.setAttribute('aria-expanded',String(!content.hidden))
    hint.textContent=content.hidden?label:'Close'
    if(content.hidden)return
    if(content===roles)tabs.forEach((tab,i)=>reveal(tab,'translateY(48px)',i*75,760))
    button.closest('section').scrollIntoView({behavior:paused?'instant':'smooth'})
  }
})
tabs.forEach((button,index)=>{
  button.onclick=()=>selectJob(index)
  button.onkeydown=e=>{
    const keys={ArrowDown:index+1,ArrowRight:index+1,ArrowUp:index-1,ArrowLeft:index-1,End:tabs.length-1,Home:0}
    if(!(e.key in keys))return
    e.preventDefault()
    const selected=(keys[e.key]+tabs.length)%tabs.length
    tabs[selected].focus()
    selectJob(selected)
  }
})
// Let titles lead, then bring each paragraph into view independently.
const scrollItems=document.querySelectorAll(
  '.books summary, .study p, .chapter h2, [role=tabpanel] > *, #other-role > div > *, '+
  '#about h2, .bio > *, #contact > *'
)
const rises=new Map()
function rise(element,delay,heading=false){
  if(paused||motion.matches||!element.animate||element.matches(':focus-within'))return
  rises.get(element)?.cancel()
  const height=Math.min(innerHeight*.14,heading?128:84)
  const animation=element.animate([
    {opacity:0,transform:'perspective(850px) translate3d(0,'+height+'px,-'+(heading?160:90)+'px) rotateX('+(heading?23:10)+'deg)'},
    {opacity:1,transform:'perspective(850px) translate3d(0,0,0) rotateX(0deg)'}
  ],{duration:heading?1050:870,delay,easing:'cubic-bezier(.18,.7,.18,1)',fill:'backwards'})
  rises.set(element,animation)
  animation.oncancel=animation.onfinish=()=>{
    if(rises.get(element)===animation)rises.delete(element)
  }
}
function revealOnScroll(){
  if(!('IntersectionObserver' in window))return
  // Extend above the document so a jump from footer to top still resets the headings.
  const enterView=new IntersectionObserver(entries=>{
    let order=0
    for(const entry of entries){
      const item=entry.target
      if(!entry.isIntersecting){
        // Re-arm only below the screen. A rise can temporarily move the
        // text out of view, so ignore exits caused by its own transform.
        if(!entry.boundingClientRect.height||
          (!rises.has(item)&&entry.boundingClientRect.top>=innerHeight)){
          item.classList.add('rise-ready')
        }
        continue
      }
      if(!item.classList.contains('rise-ready'))continue
      item.classList.remove('rise-ready')
      if(entry.boundingClientRect.bottom<0)continue
      const delay=Math.min(order++*80,240)
      const parts=item.querySelectorAll('.word, .hint, .end > a')
      if(parts.length){
        parts.forEach((part,i)=>rise(part,delay+i*75,part.classList.contains('word')))
      }else rise(item,delay)
    }
  },{rootMargin:'2000% 0px 0px'})
  scrollItems.forEach(item=>{
    item.classList.add('rise-ready')
    enterView.observe(item)
  })
}
revealOnScroll()
document.addEventListener('focusin',event=>{
  for(const [el,animation] of rises){
    if(el.contains(event.target)||event.target.contains(el))animation.finish()
  }
})
motion.addEventListener('change',()=>{
  if(motion.matches)for(const animation of rises.values())animation.finish()
})
function tuckCord(){root.classList.toggle('past-intro',scrollY>100)}
addEventListener('scroll',tuckCord,{passive:true})
tuckCord()

// Native touch and trackpad scrolling share the same snap positions as buttons.
const gallery=get('gallery')
const previousCard=get('prev-card'),nextCard=get('next-card')
function galleryStep(){return projects[1].offsetLeft-projects[0].offsetLeft}
function showPosition(){
  if(!gallery.clientWidth)return
  const count=matchMedia('(max-width:900px)').matches?1:3
  const first=Math.max(0,Math.min(projects.length-count,Math.round(gallery.scrollLeft/galleryStep())))
  previousCard.disabled=first===0
  nextCard.disabled=first+count===projects.length
  const label=(count===1?first+1:(first+1)+'–'+(first+count))+' / '+projects.length
  if(get('shown-cards').textContent!==label)get('shown-cards').textContent=label
}
function slideProjects(delta){
  const step=galleryStep()
  gallery.scrollTo({left:(Math.round(gallery.scrollLeft/step)+delta)*step,behavior:paused||motion.matches?'instant':'smooth'})
}
previousCard.onclick=()=>slideProjects(-1)
nextCard.onclick=()=>slideProjects(1)
gallery.addEventListener('scroll',showPosition,{passive:true})
gallery.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault()
  if(e.target!==gallery)gallery.focus({preventScroll:true})
  slideProjects(e.key==='ArrowRight'?1:-1)
})
new ResizeObserver(showPosition).observe(gallery)
