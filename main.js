const root=document.documentElement
const get=id=>document.getElementById(id)
const header=document.querySelector('header')
const cord=get('cord'), canvas=get('art'), pause=get('pause')
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let paused=motion.matches, flying=false
const portal=createPortal(canvas)
function setPaused(value){
  paused=value
  portal.pause(paused)
  pause.title=paused?'Play animation':'Pause animation'
  pause.setAttribute('aria-label',pause.title)
  pause.querySelector('svg').innerHTML=paused?'<path d="M6 3L17 10 6 17Z" fill="currentColor"/>':'<path d="M7 4v12M13 4v12" stroke="currentColor" stroke-width="2.6"/>'
}
setPaused(paused)
pause.onclick=()=>setPaused(!paused)
motion.addEventListener('change',e=>setPaused(e.matches))
function menu(open){
  header.classList.toggle('open',open)
  get('toggle').setAttribute('aria-expanded',String(open))
}
get('toggle').onclick=()=>menu(!header.classList.contains('open'))
document.addEventListener('click',e=>{if(!e.target.closest('#toggle'))menu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&header.classList.contains('open')){menu(false);get('toggle').focus()}})
function sticky(){header.classList.toggle('solid',scrollY>16)}
addEventListener('scroll',sticky,{passive:true});sticky()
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
  if(motion.matches)return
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
get('enter').onclick=e=>{
  if(motion.matches||paused||e.metaKey||e.ctrlKey)return
  e.preventDefault()
  if(flying)return
  flying=true
  root.classList.add('flying')
  portal.enter(()=>{
    const projects=get('projects')
    history.pushState(null,'','#projects')
    projects.scrollIntoView()
    projects.focus({preventScroll:true})
    canvas.classList.add('exit')
    setTimeout(()=>{
      root.classList.remove('flying')
      canvas.classList.remove('exit')
      portal.reset()
      flying=false
    },450)
  })
}
