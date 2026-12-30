// Project a twisted torus and a tunnel of particles through the same camera.
function createPortal(canvas) {
  const ctx=canvas.getContext('2d',{alpha:true})
  const {sin,cos,PI,min,max,pow}=Math, tau=2*PI
  const colors={
    green:[[11,132,111],[57,254,190],[211,255,113],[246,255,205]],
    glass:[[124,180,252],[21,101,212],[14,38,119],[8,27,86]],
    violet:[[103,40,185],[171,76,255],[240,170,255],[255,235,255]],
    silver:[[100,105,119],[185,190,205],[245,246,251],[255,255,255]],
    gold:[[153,76,22],[255,153,58],[255,216,138],[255,246,213]]
  }
  const root=document.documentElement
  let palette=colors[root.dataset.theme],target=palette,blendStart=-1000
  let W,H,scale,dpr,px=0,py=0,mx=0,my=0,paused=false,fly=0,playing=false
  let last=0,age=0,raf,visible=true
  const ease=x=>x<0?0:x>1?1:x*x*(3-2*x)
  const mobile=matchMedia('(max-width:760px)')
  const steps=220,layers=60
  const points=[]
  for(let j=0;j<layers;j++){
    const b=j/layers*tau
    for(let i=0;i<steps;i++){
      const a=i*tau/steps
      points.push([a,b,Math.random(),Math.random(),Math.random()])
    }
  }
  const halo=document.createElement('canvas')
  halo.width=halo.height=64
  const hc=halo.getContext('2d')
  let shades=[]
  function shadesAt(t){
    const k=ease((t-blendStart)/480)
    const rgb=target.map((arr,i)=>arr.map((v,j)=>Math.round(palette[i][j]*(1-k)+v*k)))
    shades=rgb.map(a=>'rgb('+a.join(',')+')')
    const g=hc.createRadialGradient(32,32,0,32,32,32)
    g.addColorStop(0,'rgba('+rgb[1].join(',')+',.58)')
    g.addColorStop(.24,'rgba('+rgb[1].join(',')+',.16)')
    g.addColorStop(1,'rgba('+rgb[1].join(',')+',0)')
    hc.clearRect(0,0,64,64);hc.fillStyle=g;hc.fillRect(0,0,64,64)
  }
  function resize(){
    const rect=canvas.getBoundingClientRect()
    W=rect.width;H=rect.height
    dpr=min(devicePixelRatio||1,2)
    canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr)
    ctx.setTransform(dpr,0,0,dpr,0,0)
    scale=mobile.matches?min(W*.32,106):min(W*.202,H*.341)
    request()
  }
  function draw(now){
    const white=root.dataset.theme==='glass',small=mobile.matches
    const t=age, approach=ease(fly*2.15),forward=ease((fly-.19)/.81)
    const turn=0.53+.085*sin(t*.48)+.045*px
    const cr=cos(turn),sr=sin(turn)
    const cx=(small?.5:.728)*W+(small?0:px*12),cy=small?H-171:H*.54+py*10
    const centerX=cx+(W/2-cx)*approach,centerY=cy+(H/2-cy)*approach
    const focal=scale*(1-approach)+min(W,H)*.465*approach
    ctx.clearRect(0,0,W,H)
    ctx.globalCompositeOperation=white?'source-over':'lighter'
    const bins=[[],[],[],[]]
    const spin=t*.19
    if(fly<.56){
      const camera=4.9-5.7*ease(fly*1.85)
      const tilt=.64+.05*sin(t*.66)+.04*py
      for(let idx=0;idx<points.length;idx++){
        const [u,v,n,m,q]=points[idx]
        const a=u+spin*.38, b=v+t*.34+.43*sin(3*a+t*.3)
        const wave=sin(2*a-.7*t+.66*sin(b))
        const r=1+.33*cos(b)+.095*wave+.053*cos(3*a+.47*t)
        const depth=.33*sin(b)+.18*sin(2*a-.7*t)+.07*cos(3*a+b+t)
        const x=r*cos(a),y=r*sin(a)
        const Y=y*(tilt+approach*(1-tilt))+depth*(1-approach)
        const z=(y*.7-depth*.7)*(1-approach)+sin(b)*.42
        const f=4.8/(camera+z)
        if(f<=0||f>7)continue
        const scatter=pow(n,21)*.42
        const sx=centerX+(x*cr-Y*sr+(m-.5)*scatter)*f*focal
        const sy=centerY-(x*sr+Y*cr+(q-.5)*scatter)*f*focal
        if(sx<-5||sy<-5||sx>W+5||sy>H+5)continue
        const hot=.5+.5*cos(b-2*a+.34*t)
        const lum=.34+.66*pow(.5+.5*cos(3*a+b*2+t*.32),2)
        const color=hot>.78?(m>.82?3:2):hot>.30?1:0
        const fade=ease((sx/W-.385)*9+approach)*(1-approach*.4)
        const alpha=(small?1:fade)*(.59+.41*lum)*(.58+.42*m)*(1-.95*scatter)*min(1,f*f)
        const rad=(.9+1.42*q+hot*.47)*f*min(1.26,max(.71,scale/245))*(1+scatter)
        bins[color].push(sx,sy,rad,min(1,alpha*1.25))
      }
    }
    if(fly>.18){
      const lines=small?96:154
      for(let j=0;j<170;j++){
        const z=j*.104+1.1-15.2*forward
        if(z<.38)continue
        const f=min(W,H)*.81/z,alpha=ease((fly-.18)/.26)*ease((18-j*.104)/4)*ease((1-fly)*12)
        for(let i=0;i<lines;i++){
          const a=tau*i/lines+.58*sin(j*.024+fly*4)+.005*j
          const b=3*a-.065*j+fly*4,r=1+.19*sin(b)+.12*cos(2*a+j*.057)
          const x=W/2+f*(cos(a)*r+.21*sin(j*.051)),y=H/2+f*(sin(a)*r+.19*cos(j*.047))
          if(x<0||x>W||y<0||y>H)continue
          bins[1+Number(cos(b)>.4)].push(x,y,min(7,1.5+f*.007),alpha*(.6+.35*cos(b)))
        }
      }
    }
    for(let c=0;c<4;c++){
      ctx.fillStyle=shades[c]
      const bin=bins[c]
      for(let i=0;i<bin.length;i+=4){
        const x=bin[i],y=bin[i+1],r=bin[i+2],alpha=bin[i+3]
        if(alpha<.035)continue
        ctx.globalAlpha=alpha
        if(r<1.9)ctx.fillRect(x-r/2,y-r/2,r,r)
        else{ctx.beginPath();ctx.arc(x,y,r*.52,0,tau);ctx.fill()}
        if(c>=1&&alpha>.66&&r>2.25){
          ctx.globalAlpha=alpha*.46
          const g=r*5
          ctx.drawImage(halo,x-g,y-g,g*2,g*2)
        }
      }
    }
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
  }
  let start,onArrival
  function request(){if(!raf)raf=requestAnimationFrame(frame)}
  function frame(now){
    raf=0
    if(!visible&&!playing)return
    if(!paused)age+=min(50,now-last)/1000
    last=now
    px+=(mx-px)*.06;py+=(my-py)*.06
    if(playing)fly=min(1,(now-start)/1980)
    if(now-blendStart<550||!shades.length)shadesAt(now)
    draw(now)
    if(fly>=1){playing=false;onArrival();return}
    if(!paused||playing||now-blendStart<500)request()
  }
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)request()})
  observer.observe(canvas)
  window.addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5})
  new ResizeObserver(resize).observe(canvas)
  resize()
  return {
    color(){palette=target;target=colors[root.dataset.theme];blendStart=performance.now();request()},
    pause(v){paused=v;request()},
    enter(fn){playing=true;start=performance.now();onArrival=fn;resize()},
    reset(){fly=0;resize()}
  }
}
