// Flowing particle sheets and a perspective flight through Pratham’s work.
function createWaves(canvas){
  const ctx=canvas.getContext('2d'),root=document.documentElement
  const {sin,cos,PI,min,max,abs,floor}=Math, tau=PI*2
  const clamp=x=>max(0,min(x,1))
  const smooth=x=>(x=clamp(x),x*x*(3-2*x))
  let seed=627
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const palettes={
    green:['#001914','#128467','#52efb0','#cffc64','#ffef90','#ffffdf'],
    glass:['#f7faff','#498fdc','#297cfa','#123de1','#0869ca','#112871'],
    silver:['#060607','#5d6672','#c7c9ce','#eceef1','#bebfd5','#ffffff'],
    violet:['#10081a','#6435ab','#b387ff','#f0baff','#ffb8fa','#fff0ff'],
    gold:['#160d08','#a3521f','#fb9036','#ffce72','#ffe5a8','#fffaf0']
  }
  // Cubic splines describe the five main crests. Each carries evolving folds
  // and a field of particles at different depths.
  const sheets=[
    {path:[.23,.112,.10,.14,.067,.057,.185,.253,.236,.136,.102,.02,-.03],color:2,power:.52,spread:.052,n:2750,angle:1.3},
    {path:[.83,.84,.877,.88,.828,.708,.592,.486,.30,.219,.037,-.05,-.2],color:2,power:.92,spread:.063,n:3850,angle:2.16},
    {path:[.86,.86,.867,.885,.854,.79,.707,.611,.50,.316,.24,.155,.01],color:3,power:1,spread:.07,n:5600,angle:.21},
    {path:[.97,.91,.892,.901,.845,.786,.79,.814,.724,.574,.539,.557,.64],color:2,power:.48,spread:.069,n:2650,angle:3.72},
    {path:[1.08,1.028,1.02,1.006,.969,.956,.902,.895,.915,.901,.843,.786,.73],color:2,power:.34,spread:.053,n:1900,angle:1.01}
  ]
  function curve(path,x){
    const p=clamp(x)*10, i=min(9,floor(p)), a=p-i
    const b=path[i],c=path[i+1],d=path[i+2],e=path[i+3]
    return c+.5*a*(d-b+a*(2*b-5*c+4*d-e+a*(3*(c-d)+e-b)))
  }
  const steps=148
  for(const sheet of sheets){
    sheet.rows=Array.from({length:44},(_,i)=>({
      h:2*i/43-1, y:new Float32Array(steps+1),rand:random()
    }))
    sheet.particles=Array.from({length:Math.round(sheet.n*1.42)},()=>({
      x:random(),v:.004+.013*random(),row:floor(random()*44),width:random()**2.15,
      size:random()**5,phase:tau*random(),y:(random()-.5)*2,light:random()
    }))
  }
  // A slower outer layer drifts between the ribbons and out to the edges.
  const field=Array.from({length:3600},()=>({
    u:random(),v:random(),speed:.002+.007*random(),phase:tau*random(),
    radius:.7+1.54*random()**4
  }))
  function scatter(t,base,power){
    const count=small?1650:field.length
    for(let i=0;i<count;i++){
      const p=field[i],u=(p.u+t*p.speed)%1
      const v=p.v+.018*sin(p.phase+u*11+t*.19)
      const clear=small?max((v-.46)*8,(.15-v)*14):
        max((u-.45)*6,(.31-v)*8,(v-.68)*9,(.09-u)*13)
      const glint=.49+.3*cos(t*.68+p.phase)
      ctx.globalAlpha=power*glint*(.055+.8*smooth(clear))
      ctx.fillStyle=colors[i%5===0?4:2]
      const d=p.radius*base
      ctx.fillRect(u*W,v*H,d,d)
    }
  }
  let W,H,ratio,small,colors,light,stopped=false,raf=0,age=0,last=0,begin=null,done
  let pointerX=0,pointerY=0,dx=0,dy=0
  const mist=document.createElement('canvas'),fog=mist.getContext('2d')
  function size(){
    W=canvas.clientWidth;H=canvas.clientHeight
    if(!W||!H)return
    small=W<=H
    ratio=min(devicePixelRatio||1,2,Math.sqrt(2600000/(W*H)))
    canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio)
    ctx.setTransform(ratio,0,0,ratio,0,0)
    mist.width=Math.ceil(W/10);mist.height=Math.ceil(H/10)
    request()
  }
  function tint(){
    colors=palettes[root.dataset.theme]
    light=root.dataset.theme==='glass'
    request()
  }
  function path(c,row){
    c.beginPath()
    for(let j=0;j<=steps;j++)c.lineTo(j*W/steps,row.y[j])
  }
  function waves(t,q){
    const zoom=1/(1-.91*q), vanishingX=small?.52:.646, vanishingY=small?.749:.56
    const cx=W*(vanishingX+(.5-vanishingX)*q), cy=H*(vanishingY+(.5-vanishingY)*q)
    const base=min(1.5,max(.75,W/1280)), power=1-smooth((q-.36)/.64)
    ctx.save()
    ctx.translate(cx,cy)
    ctx.scale(zoom,zoom)
    ctx.translate(-W*vanishingX,-H*vanishingY)
    fog.setTransform(mist.width/W,0,0,mist.height/H,0,0)
    fog.clearRect(0,0,W,H)
    fog.globalCompositeOperation=light?'source-over':'lighter'
    for(let l=0;l<sheets.length;l++){
      const s=sheets[l]
      for(let j=0;j<=steps;j++){
        const x=j/steps, phase=x*13+s.angle
        const lift=.014*sin(phase+t*.27)+.012*sin(x*7-t*.31+s.angle)+dy*.016
        let mid=curve(s.path,x)+lift
        if(small)mid=l===0?mid*.42:.50+mid*.505
        const angle=phase+.62*sin(phase*.42+t*.25)+t*.17+dx*.12
        const width=s.spread*(small?.58:1)
        for(const row of s.rows){
          const h=row.h
          const fold=h*(.82*sin(angle+h*1.12)+.38*cos(x*19-1.8*h-t*.24))
          const twist=.28*h*sin(phase*1.8+t*.26+3*h)
          row.y[j]=H*(mid+width*(fold+twist+h*.42+row.rand*.025))
        }
      }
      for(let j=3;j<44;j+=12){
        path(fog,s.rows[j])
        fog.strokeStyle=colors[s.color]
        fog.lineWidth=H*(small?.038:.067)
        fog.globalAlpha=s.power*.1
        fog.stroke()
      }
    }
    ctx.globalAlpha=power*(light?.38:.85)
    fog.filter='blur(1.65px)'
    fog.globalCompositeOperation='copy'
    fog.globalAlpha=1
    fog.drawImage(mist,0,0,W,H)
    fog.filter='none'
    ctx.drawImage(mist,0,0,W,H)
    scatter(t,base,power)
    for(let l=0;l<sheets.length;l++){
      const s=sheets[l], k=s.power*power
      const dye=ctx.createLinearGradient(0,0,W,0)
      dye.addColorStop(0,colors[s.color]+'46')
      dye.addColorStop(.41,colors[s.color])
      dye.addColorStop(.94,colors[s.color])
      ctx.strokeStyle=dye
      for(const r of s.rows){
        path(ctx,r)
        ctx.lineWidth=(.33+.47*r.rand)*base
        ctx.globalAlpha=k*(.033+.079*r.rand+.29*(1-abs(r.h))**6)
        ctx.stroke()
      }
      const dust=s.particles, count=small?floor(dust.length*.55):dust.length
      for(let i=0;i<count;i++){
        const p=dust[i],u=(p.x+t*p.v)%1,x=u*W
        const a=u*steps,b=floor(a),line=s.rows[p.row].y
        const dist=p.width*(small?.14:.215)*H
        const y=line[b]+(line[b+1]-line[b])*(a-b)+dist*(p.y+.20*sin(p.phase+t*.45))
        const blink=.66+.34*cos(p.phase*3+t*.88)
        const intensity=(.36+k*.64)*(.32+p.light*.76)*blink*power*(.66+.34*smooth(u*2))
        const side=(.68+.68*p.width+p.size*1.53)*base*(small?.86:1)
        ctx.fillStyle=colors[p.light>.92?5:p.light>.72?4:s.color]
        ctx.globalAlpha=intensity
        ctx.fillRect(x,y,side,side)
        if(side>2.15&&p.light>.67){
          ctx.globalAlpha=intensity*.105
          ctx.fillRect(x-side*.72,y-side*.72,2.44*side,2.44*side)
        }
      }
    }
    ctx.restore()
  }
  const chapters=[
    ['Python','TACTTREE','clean = df.drop_duplicates()'],
    ['SQL','TACTTREE','SELECT COUNT(*) FROM sales'],
    ['Excel','TACTTREE','=SUMIF(A:A, E2, B:B)'],
    ['PySpark','AMAZON BOOK REVIEWS','reviews.groupBy("year").count()'],
    ['Figma','MAMO TECHNOLABS','Wireframes   →   Prototypes'],
    ['JavaScript','SBIZZLE','items.map(renderItem)'],
    ['React','SBIZZLE','<Dashboard data={sales} />']
  ]
  // Staggered pairs travel above and below the main type, in separate lanes.
  const vocabulary=[
    ['pandas','Data cleaning'], ['MySQL','50,000+ rows'],
    ['Data quality','Queries'], ['Reporting','Spreadsheets'],
    ['Spark SQL','Book reviews'], ['Rankings','Partitioning'],
    ['Wireframes','User flows'], ['Prototypes','UI design'],
    ['HTML','CSS'], ['Components','Responsive layouts'],
    ['RetailIQ','CampusConnect'], ['DockShift','Dashboards']
  ]
  function wordLanes(time,fade){
    const interval=(duration-1.5)/vocabulary.length
    const scale=min(W,H)
    ctx.save()
    ctx.textBaseline='middle'
    ctx.shadowColor=colors[0]
    ctx.shadowBlur=6
    for(let i=0;i<vocabulary.length;i++){
      for(let row=0;row<2;row++){
        const t=time-.95-interval*(i+row*.38)
        if(t<-.68||t>.68)continue
        const depth=1/(1-.46*t)
        const direction=(i+row)%2?1:-1
        const x=direction*W*.237*depth
        const y=(row?1:-1)*H*(small?.307:.325)*depth
        const size=scale*(small?.0335:.0275)*depth
        ctx.globalAlpha=fade*.86*smooth((t+.68)/.48)*smooth((.68-t)/.44)
        ctx.fillStyle=colors[(i+row*3)%3===0?3:2]
        ctx.font='520 '+size+'px DM, sans-serif'
        ctx.fillText(vocabulary[i][row],x,y,min(.39*W,W-2*abs(x)-.075*W))
      }
    }
    ctx.restore()
  }
  const spacing=.84,firstBeat=1.21
  const duration=firstBeat+(chapters.length-1)*spacing+.85
  const code=['df.dropna()', 'useEffect()', 'SUM(revenue)', 'LEFT JOIN', 'SELECT DISTINCT', 'spark.read.csv(path)', 'ORDER BY year', 'data.filter(isValid)', 'import pandas as pd','df.isna().sum()','GROUP BY country','SELECT * FROM orders','FROM reviews','AVG(rating)','return <Chart />','useState([])','display: grid','grid-template-columns: 1fr','<Button />','df.describe()','COUNT(*)','df.to_excel(path)','import React','df.groupby("year")','ORDER BY sales DESC','<Report />','figma.createFrame()','gap: 16px']
  const dust=Array.from({length:2450},()=>[random()*tau,.23+random()**2*1.9,random()*9,random()])
  function flight(time){
    const start=smooth((time-.40)/.70), fade=start*(1-smooth((time-duration+.56)/.56))
    if(!fade)return
    const travel=(time-.56)*1.24, unit=min(W,H), radius=small?W*.82:H*.96
    const focusX=W*(.5+.024*sin(travel*1.7)), focusY=H*(.5+.028*sin(travel*1.2))
    ctx.save()
    ctx.translate(focusX,focusY)
    const glow=ctx.createRadialGradient(0,0,0,0,0,unit*.65)
    glow.addColorStop(0,colors[2]);glow.addColorStop(.32,colors[1]);glow.addColorStop(1,colors[0])
    ctx.globalAlpha=.2*fade;ctx.fillStyle=glow;ctx.fillRect(-W,-H,W*2,H*2)
    // Camera looks along +z. Successive particles trace a spiralling tube.
    for(let l=0;l<64;l++){
      const a=l*tau/64
      ctx.strokeStyle=colors[l%5?2:3]
      ctx.lineWidth=.56
      ctx.globalAlpha=fade*(.055+.065*cos(a*6)**6)
      ctx.beginPath()
      for(let j=0;j<=76;j++){
        const z=.32+j*j*.00117, b=a+.25*sin(z+travel*.6)+.28*z
        const r=radius*(.78+.19*sin(5*a+z*1.7+travel*.75)+.05*sin(a*9))/z
        ctx.lineTo(r*cos(b)*1.48,r*sin(b))
      }
      ctx.stroke()
    }
    for(const [a,r,d,k] of dust){
      const z=(d+9-travel)%9
      if(z<.12)continue
      const b=a+.24*sin(travel*.47+d),scale=radius*r/z
      const x=cos(b)*scale*1.3,y=sin(b)*scale
      if(abs(x)>W*.57||abs(y)>H*.58)continue
      const size=min(3,.35+1.8*k/z)
      ctx.globalAlpha=fade*(.22+.73*k)*smooth((9-z)*.62)
      ctx.strokeStyle=colors[k>.8?5:k>.6?3:2];ctx.lineWidth=size
      const speed=1+.033/z
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x*speed,y*speed);ctx.stroke()
    }
    ctx.globalCompositeOperation='source-over'
    ctx.textAlign='center'
    for(let i=0;i<74;i++){
      const z=(i*9/74+9-travel)%9
      if(z<.42||z>6)continue
      const a=i*2.4+.035*travel,r=radius*(.81+.19*sin(i))/z
      const x=r*cos(a)*(small?1.22:1.83),y=r*sin(a)*(small?1.9:1.12)
      if(abs(x)>W*.68||abs(y)>H*.55)continue
      ctx.fillStyle=colors[i%4===0?3:2]
      ctx.globalAlpha=.28*fade*(.15+.85*smooth((abs(y)/H-.26)*8))*smooth((6-z)/3)*smooth((z-.45)/.65)
      ctx.font=(unit*.035/z)+'px monospace'
      ctx.fillText(code[i%code.length],x,y)
    }
    wordLanes(time,fade)
    for(let i=chapters.length-1;i>=0;i--){
      const z=1+(firstBeat+i*spacing-time)*1.11
      if(z<=.36||z>2.05)continue
      const side=i%2===0?-1:1
      const x=side*W*(small?.034:.139)/z,y=-side*H*(small?.095:.086)/z
      const opacity=smooth((2.05-z)/.84)*smooth((z-.36)/.46)
      // Keep the words legible while the camera passes them.
      const font=unit*(small?.0833:.06885)/(.43+.57*z)
      const [label,company,snippet]=chapters[i]
      ctx.save()
      ctx.translate(x,y)
      ctx.rotate(side*.036*(1-z))
      ctx.globalAlpha=opacity*fade
      ctx.shadowColor=colors[0];ctx.shadowBlur=16
      ctx.fillStyle=colors[3]
      ctx.font='600 '+font*.226+'px monospace'
      ctx.fillText(company.split('').join(' '),0,-font*.90)
      ctx.fillStyle=light?'#0a1c47':'#fffef6'
      ctx.font='700 '+font+'px DM, sans-serif'
      ctx.fillText(label,0,font*.19,W*.82)
      ctx.fillStyle=colors[light?5:2]
      ctx.font=font*.27+'px monospace'
      ctx.fillText(snippet,0,font*.81,W*.82)
      ctx.restore()
    }
    ctx.restore()
  }
  function request(){if(!raf)raf=requestAnimationFrame(frame)}
  function frame(now){
    raf=0
    if(!W||!H||root.classList.contains('entered'))return
    if(!stopped)age+=min(.06,max(0,(now-last)/1000))
    last=now
    dx+=(pointerX-dx)*.045;dy+=(pointerY-dy)*.045
    const time=begin===null?0:max(0,(now-begin)/1000)
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
    ctx.fillStyle=colors[0];ctx.fillRect(0,0,W,H)
    ctx.globalCompositeOperation=light?'source-over':'lighter'
    if(time<1.1)waves(age,smooth(time/1.1))
    if(time>.4)flight(time)
    if(time>=duration||stopped&&begin!==null){
      begin=null;done();return
    }
    if(!stopped)request()
  }
  addEventListener('pointermove',e=>{pointerX=e.clientX/innerWidth-.5;pointerY=e.clientY/innerHeight-.5})
  new ResizeObserver(size).observe(canvas)
  size();tint()
  return {color:tint,pause(v){stopped=v;request()},enter(fn){done=fn;begin=performance.now();request()},reset(){begin=null;size()}}
}
