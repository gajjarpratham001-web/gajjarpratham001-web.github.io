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
const portal=createPortal(canvas)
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
  get('announce').textContent=paused?'Motion paused':'Motion on. Select Enter portfolio to travel through the ring.'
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
get('ring').onclick=get('enter').onclick=e=>{
  if(paused||e.metaKey||e.ctrlKey)return
  e.preventDefault()
  if(flying)return
  flying=true
  root.classList.add('flying')
  portal.enter(()=>{
    const projects=get('projects')
    history.pushState(null,'','#projects')
    projects.scrollIntoView()
    showSlide(active,1,true)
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

const gallery=document.querySelector('.gallery')
const slides=Array.from(gallery.querySelectorAll('.slide'))
const markers=Array.from(document.querySelectorAll('.markers button'))
let active=0,swipeOrigin,swiped=false
function reveal(element,from,delay=0,duration=630){
  if(paused||!element.animate)return
  element.animate([{opacity:0,transform:from},{opacity:1,transform:'none'}],
    {delay,duration,fill:'backwards',easing:'cubic-bezier(.18,.78,.2,1)'})
}
function showSlide(i,direction=1,arrival=false){
  active=(i+slides.length)%slides.length
  slides.forEach((slide,n)=>{
    slide.hidden=n!==active
    markers[n].setAttribute('aria-pressed',String(n===active))
  })
  get('count').textContent='0'+(active+1)+' / 03'
  const picture=slides[active].querySelector('.cover')
  const copy=slides[active].querySelector('.copy')
  get('preview').firstChild.textContent=active===1?'Preview team builder ':'Preview dashboard '
  reveal(picture,arrival?'perspective(900px) translateZ(-150px)':'translateX('+direction*45+'px) scale(.97)',arrival?100:0,740)
  reveal(copy,'translateY(25px)',arrival?245:80)
}
markers.forEach((button,n)=>button.onclick=()=>showSlide(n,n<active?-1:1))
document.querySelector('.next').onclick=()=>showSlide(active+1)
document.querySelector('.prev').onclick=()=>showSlide(active-1,-1)
get('projects').addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key)||get('screen').open)return
  e.preventDefault()
  const d=e.key==='ArrowRight'?1:-1
  const updateFocus=gallery.contains(document.activeElement)
  showSlide(active+d,d)
  if(updateFocus)slides[active].querySelector('a').focus({preventScroll:true})
})
gallery.addEventListener('pointerdown',e=>{swiped=false;swipeOrigin=[e.clientX,e.clientY]})
gallery.addEventListener('pointercancel',()=>{swipeOrigin=null})
gallery.addEventListener('pointerup',e=>{
  if(!swipeOrigin)return
  const dx=e.clientX-swipeOrigin[0],dy=e.clientY-swipeOrigin[1]
  swipeOrigin=null
  if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4){
    swiped=true
    const direction=dx<0?1:-1
    showSlide(active+direction,direction)
  }
})
gallery.addEventListener('click',e=>{if(swiped&&e.detail)e.preventDefault()})
get('preview').onclick=()=>{
  const dialog=get('screen'),img=dialog.querySelector('img')
  img.src='assets/demo'+active+'.webp'
  img.alt=slides[active].querySelector('h3').textContent+' interface'
  dialog.showModal()
}
get('screen').addEventListener('click',e=>{if(e.target===get('screen'))get('screen').close()})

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
    if(entry.target===gallery){
      if(!flying)showSlide(active,1,true)
    }else reveal(entry.target,'translateY(32px)',0,700)
  })
},{rootMargin:'0px 0px -7% 0px'})
;[gallery,chapter,...document.querySelectorAll('#about > *,#contact > *, .books')].forEach(el=>enterView.observe(el))
document.querySelectorAll('.scroll,.end a[href="#home"]').forEach(link=>{
  link.onclick=e=>{
    if(e.metaKey||e.ctrlKey)return
    e.preventDefault()
    const target=document.querySelector(link.hash)
    history.pushState(null,'',link.hash)
    target.scrollIntoView({behavior:paused?'instant':'smooth'})
    target.focus({preventScroll:true})
  }
})
function tuckCord(){root.classList.toggle('past-intro',scrollY>100)}
addEventListener('scroll',tuckCord,{passive:true})
tuckCord()
