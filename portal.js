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
  const steps=mobile.matches?158:238,layers=mobile.matches?56:84
  const points=[]
  for(let j=0;j<layers;j++){
    const b=j/layers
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
    const t=age*.24, approach=ease(fly*2.28),forward=ease((fly-.19)/.81)
    const idle=1-approach
    const cx=(small?.51:.693)*W+(small?0:px*19)
    const cy=(small?H-180:H*.524)+py*12
    const centerX=cx+(W/2-cx)*approach,centerY=cy+(H/2-cy)*approach
    const width=small?W/2:W*.345, height=small?min(W*.415,174):H*.45
    ctx.clearRect(0,0,W,H)
    ctx.globalCompositeOperation=white?'source-over':'lighter'
    const bins=[[],[],[],[]]
    if(fly<.54){
      // Roll a flared sheet of points around the entrance. The outer strands
      // extend beyond the frame, while the centre stays aligned with the camera.
      const rotation=.395+.046*sin(t*.65)+.035*px
      const cr=cos(rotation),sr=sin(rotation)
      const near=1.0-1.24*ease(fly*1.91)
      for(let idx=0;idx<points.length;idx++){
        const [u,v,n,m,q]=points[idx]
        const a=u+t*.22
        const theta=a+v*(1.42+.14*sin(a*2+t*.51))
        const c=cos(theta),s=sin(theta)
        const fold=3*theta+v*5.65-t*.7
        const flare=pow(v,1.48)
        const tail=pow(Math.abs(c),6)
        const widthWave=1+.145*sin(2*theta+1.4*v+t*.44)+.14*cos(fold)
        const x=(.25+flare*(.56+.78*tail)*widthWave)*c
        const y=(.15+flare*(.71+.135*sin(2*theta-t*.37)))*s
        const warp=v*(.195*sin(fold)+.07*sin(2*fold+.8))
        const depth=.16*v*sin(2*theta+3*v)+.15*v*cos(fold)
        const f=1/(near+depth+approach*.17*v)
        if(f<=0||f>9)continue
        const noise=pow(n,20)*.12*flare
        const dx=(x*cr-(y+warp)*sr+(m-.5)*noise)
        const dy=(x*sr+(y+warp)*cr+(q-.5)*noise)
        const sx=centerX+dx*f*(width*idle+min(W,H)*.68*approach)
        const sy=centerY-dy*f*(height*idle+min(W,H)*.73*approach)
        if(sx<0||sy<0||sx>W||sy>H)continue
        const crest=pow(.5+.5*cos(fold-1.36),5)
        const trail=.5+.5*cos(2*a+3.2*v-t*.4)
        const hot=.62*crest+.38*trail
        const color=hot>.65?(m>.81?3:2):hot>.19?1:0
        const across=ease((sx/W-.421+ease((sy/H-.782)*7)*.39)*9+approach)
        const fade=small?ease((sy-(H-365))/70)*ease((H-sy-18)/68):across*ease(sy/(H*.13))*ease((H-sy)/(H*.09))
        const alpha=fade*(.43+.53*m)*(.45+.76*hot)*(.33+.67*ease(v*3))*(1-ease((v-.84)*6.4))
        const rad=(.95+1.63*q+.49*hot)*(.45+.88*v)*f*min(1.31,max(.73,scale/230))
        bins[color].push(sx,sy,min(8,rad),min(1,alpha*1.5))
      }
    }
    if(fly>.18){
      const lines=small?80:126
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
        if(r<3.1)ctx.fillRect(x-r/2,y-r/2,r,r)
        else{ctx.beginPath();ctx.arc(x,y,r*.52,0,tau);ctx.fill()}
        if(c>=1&&alpha>.72&&r>2.45&&i%12===0){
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
    if(!visible&&!playing||fly===1&&!playing)return
    if(!paused)age+=min(160,max(0,now-last))/1000
    last=now
    px+=(mx-px)*.06;py+=(my-py)*.06
    if(playing)fly=ease((now-start)/2700)
    if(now-blendStart<550||!shades.length||palette!==target){shadesAt(now);if(now-blendStart>=480)palette=target}
    draw(now)
    if(playing&&fly>=1){playing=false;onArrival();return}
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
