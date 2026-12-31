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
let drag=null,animation
function bounce(distance,angle){
  cord.style.height='';cord.style.transform=''
  if(paused)return
  const base=cord.offsetHeight
  animation=cord.animate([
    {height:base+distance+'px',transform:'rotate('+angle+'deg)'},
    {height:base-5+'px',transform:'rotate(-8deg)',offset:.28},
    {height:base+2+'px',transform:'rotate(5deg)',offset:.54},
    {height:base+'px',transform:'rotate(-2deg)',offset:.78},
    {height:base+'px',transform:'rotate(0deg)'}
  ],{duration:680,easing:'ease-out'})
}
cord.onpointerdown=e=>{
  if(e.button!==0||drag)return
  animation?.cancel()
  cord.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,base:cord.offsetHeight,d:0,a:0}
}
cord.onpointermove=e=>{
  if(!drag||e.pointerId!==drag.id)return
  drag.d=Math.min(105,Math.max(0,e.clientY-drag.y)*.78)
  drag.a=Math.min(18,Math.max(-18,(drag.x-e.clientX)*.25))
  cord.style.height=drag.base+drag.d+'px'
  cord.style.transform='rotate('+drag.a+'deg)'
}
cord.onpointerup=cord.onpointercancel=e=>{
  if(!drag||e.pointerId!==drag.id)return
  if(e.type==='pointerup')switchTheme()
  bounce(Math.max(28,drag.d),drag.a)
  drag=null
}
cord.onclick=e=>{if(e.detail===0){switchTheme();bounce(28,0)}}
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

const roles=get('roles'),chapter=document.querySelector('.chapter-title')
const tabs=Array.from(roles.querySelectorAll('[role=tab]'))
function selectJob(index){
  tabs.forEach((button,i)=>{
    const selected=i===index
    button.setAttribute('aria-selected',String(selected))
    button.tabIndex=selected?0:-1
    const details=get('role'+i)
    details.hidden=!selected
    if(selected)reveal(details,'translateY(20px)',0,460)
  })
}
chapter.onclick=()=>{
  roles.hidden=!roles.hidden
  chapter.setAttribute('aria-expanded',String(!roles.hidden))
  chapter.querySelector('.hint').textContent=roles.hidden?'Explore 4 roles':'Close roles'
  if(!roles.hidden){
    tabs.forEach((tab,i)=>reveal(tab,'translateX(-24px)',i*65))
    reveal(document.querySelector('.role-panels'),'translateY(32px)',160)
    get('experience').scrollIntoView({behavior:paused?'instant':'smooth'})
  }
}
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
const enterView=new IntersectionObserver(entries=>{
  entries.forEach(entry=>{
    if(!entry.isIntersecting)return
    enterView.unobserve(entry.target)
    reveal(entry.target,'translateY(32px)',0,700)
  })
},{rootMargin:'0px 0px -7% 0px'})
;[chapter,...document.querySelectorAll('#about > *,#contact > *, .books')].forEach(el=>enterView.observe(el))
function tuckCord(){root.classList.toggle('past-intro',scrollY>100)}
addEventListener('scroll',tuckCord,{passive:true})
tuckCord()
