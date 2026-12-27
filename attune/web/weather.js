'use strict';
// A separate transparent foreground. The shared renderer owns time, scheduling,
// image scale and the reading mask. Particle trajectories are functions of time.
(() => {
  const modes = [
    { id: 'off', name: '无前景', desc: '只保留背景场景' },
    { id: 'rain_ripples', name: '窗前细雨', desc: '斜雨掠过，窗边凝结几滴水珠' },
    { id: 'winter_snow', name: '深冬初雪', desc: '远处雪粒轻落，近处雪花随风翻转' },
    { id: 'shooting_stars', name: '流星过境', desc: '偶尔有一束银蓝星迹划过夜空' },
    { id: 'sakura_petals', name: '暮春落樱', desc: '花瓣被微风卷起，缓缓翻面落下' },
    { id: 'fireflies', name: '仲夏萤火', desc: '疏落的萤火沿弧线游动，明暗交替' },
    { id: 'warm_embers', name: '余烬浮光', desc: '细小暖金火星从下方升起，在高处熄灭' },
  ];
  const tau = 2*Math.PI, fract = x => x - Math.floor(x);
  const hash = x => fract(Math.sin(x * 78.613 + 22.37) * 41395.321);
  const field = Array.from({length: 300}, (_,i) => ({
    x:hash(i+23), y:hash(i+534), z:hash(i+1172), phase:tau*hash(i+1958), spin:hash(i+2439)
  }));
  const sprites = new Map();
  // Small reusable soft discs avoid full-canvas blur, including on phone GPUs.
  function disc(ctx,x,y,r,color,sharp=false) {
    const key=color+sharp;
    let sprite=sprites.get(key);
    if (!sprite) {
      sprite=document.createElement('canvas');sprite.width=sprite.height=64;
      const g=sprite.getContext('2d'), grad=g.createRadialGradient(32,32,0,32,32,32);
      grad.addColorStop(0,color+'ff');
      grad.addColorStop(sharp?0.44:0.19,color+(sharp?'ed':'a5'));
      grad.addColorStop(sharp?0.72:0.54,color+(sharp?'75':'35'));
      grad.addColorStop(1,color+'00');
      g.fillStyle=grad;g.fillRect(0,0,64,64);
      sprites.set(key,sprite);
    }
    ctx.drawImage(sprite,x-r,y-r,2*r,2*r);
  }
  function line(ctx,x,y,dx,dy,width,color) {
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
    ctx.moveTo(x,y);ctx.lineTo(x+dx,y+dy);ctx.stroke();
  }
  function drizzle({ctx,w,h,t,light,kick=0,high=0,beat=0},n,scale) {
    const tint=light?'#395d87':'#c3deff';
    const tilt=-0.22 + Math.sin(t*0.49)*0.035;
    for(let i=0;i<n;i++) {
      const p=field[i], z=p.z*p.z;
      const vy=(270+475*z)*scale, d=vy*(0.033+0.012*p.spin);
      const y=fract(p.y+t*vy/(h+2*d))*(h+2*d)-d;
      const x=fract(p.x+(tilt*y+9*Math.sin(t*0.73+p.phase))/(w+30))*(w+30)-15;
      const streak=d*(1+z*(.27*kick+.20*high));
      ctx.globalAlpha=(.18+z*(.35+.17*beat))*(.79+.21*Math.cos(p.phase+y*.021));
      line(ctx,x,y,-streak*tilt,-streak,scale*(.52+z*.63),tint);
      if(z>0.72) line(ctx,x,y,-d*tilt*0.19,-d*0.19,1.2*scale,light?'#183456':'#f5feff');
    }
    // Edge beads gather, hold on the glass, then slide away under gravity.
    for (let i=0;i<n/8;i++) {
      const p=field[i+17], a=fract(p.phase+t*(0.062+p.z*0.06));
      const x=(i%2?1-p.x*0.145:p.x*0.145)*w;
      const y=(p.y*0.91+0.015)*h + 54*scale*Math.max(0,(a-0.67)*3)**2;
      const r=(1.2+p.spin*2.25)*scale*(.6+a*.65+.16*kick*p.spin);
      ctx.globalAlpha=0.68*Math.sin(Math.PI*a);
      ctx.fillStyle='#18293d68';ctx.beginPath();ctx.ellipse(x,y,r,r*1.37,0,0,tau);ctx.fill();
      disc(ctx,x+r*0.2,y+r*0.68,r*0.82,'#e6f5ff',true);
      line(ctx,x-r*0.35,y-r*0.65,r*0.42,-r*0.12,0.82,'#f5fcff');
    }
  }
  function snowfall({ctx,w,h,t,light,kick=0,high=0,bass=0},n,scale) {
    const blue=light?'#49749d':'#cae7ff', white=light?'#6d8fbd':'#f3faff';
    for(let i=0;i<n;i++){
      const p=field[i], z=p.z*p.z, a=p.phase+t*(0.43+p.spin*0.36);
      const y=fract(p.y+t*(14+z*38)*scale/(h+32))*(h+32)-16;
      const shift=scale*((4+z*5)*t+Math.sin(a)*(8+z*19)+12*Math.sin(0.46*t+y*0.005));
      const x=fract(p.x+(shift+scale*z*(9*kick+4*bass)*Math.sin(a))/(w+42))*(w+42)-21;
      const r=scale*(1.07+3.1*z)*(1+.24*high+.16*z*kick);
      ctx.globalAlpha=(0.46+0.43*z)*(0.81+0.19*Math.cos(a));
      if(p.z>0.94) {
        ctx.globalAlpha*=0.58;
        disc(ctx,x,y,r*2.5,white);
      } else if(p.z>0.84) {
        ctx.save();ctx.translate(x,y);ctx.rotate(a*.66+.45*kick*p.spin);
        ctx.scale(1,0.76+0.2*Math.sin(a*1.15));
        for(let j=0;j<3;j++){
          line(ctx,-r*1.45,0,r*2.9,0,0.93*scale,white);
          ctx.rotate(Math.PI/3);
        }
        disc(ctx,0,0,r*1.5,white);ctx.restore();
      } else disc(ctx,x,y,r*1.3,z<0.22?blue:white,true);
    }
  }
  function petals({ctx,w,h,t,light,kick=0,mid=0},n,scale) {
    const face=light?'#d45989':'#ffbecf', edge=light?'#af3364':'#ffe5ed';
    for(let i=0;i<n;i++) {
      const p=field[i], z=p.z*p.z, a=p.phase+t*(0.61+p.spin*0.53);
      const y=fract(p.y+t*(19+20*z)*scale/(h+52))*(h+52)-26+8*Math.cos(a);
      const x=fract(p.x+scale*(t*(13+z*14)+32*Math.sin(a)+21*Math.sin(t*0.31+y*0.008))/(w+50))*(w+50)-25;
      ctx.save();ctx.translate(x,y-scale*z*(8*kick+5*mid));ctx.rotate(a*1.2+.5*Math.cos(a)+.35*kick*Math.sin(p.phase));
      const size=(.47+z*.79)*scale*(1+.17*mid);
      ctx.scale(size, size*(0.1+0.87*Math.abs(Math.cos(a*1.25))));
      ctx.globalAlpha=0.5+0.36*z;
      ctx.fillStyle=face; ctx.beginPath(); ctx.moveTo(-6,0);
      ctx.bezierCurveTo(-1,-6,6,-5,6,-1.5);ctx.lineTo(4.3,0);ctx.lineTo(6,1.4);
      ctx.bezierCurveTo(4,5,0,5,-6,0);ctx.fill();
      ctx.fillStyle=edge;ctx.beginPath();ctx.moveTo(-6,0);ctx.quadraticCurveTo(0,1,5.5,1.5);
      ctx.bezierCurveTo(3,5,0,5,-6,0);ctx.fill();ctx.restore();
    }
  }
  function lights({ctx,w,h,t,light,mid=0,high=0,kick=0,beat=0},n,scale,warm) {
    const color=warm?(light?'#bc4612':'#ffa24f'):(light?'#268d7b':'#b6ff9c');
    for(let i=0;i<n;i++){
      const p=field[i], z=p.z**2,a=p.phase+t*(0.57+p.spin*0.52);
      const u=fract(p.y+t*(0.029+0.05*z));
      const y=warm?h*(1.04-u*0.94):h*(0.20+0.76*p.y)+scale*(27*Math.sin(a)+12*Math.cos(2.1*a));
      const x=p.x*w+scale*(21*Math.cos(1.16*a)+(warm?12*Math.sin(2.7*a):30*Math.sin(a*0.54)));
      const r=(1+z*1.6)*scale*(1+(.18+.32*z)*kick+.22*high), glow=warm?1-u:0.14+0.86*(0.5+0.5*Math.sin(a*1.4))**2;
      ctx.globalAlpha=Math.min(0.96,glow*(.8+mid*.18+.12*Math.sin(a*2))+.19*beat*(.3+z));
      const tint=!warm && i%3===0 ? (light?'#a58019':'#ffed78') : color;
      disc(ctx,x,y,r*5.4,tint);
      if(warm) line(ctx,x,y,Math.cos(a)*r,1.5*r,0.62*r,light?tint:'#ffe8a0');
      else disc(ctx,x,y,r*0.98,light?tint:'#ffffd4',true);
    }
  }
  function meteors({ctx,w,h,t,light,preview,beat=0,high=0,kick=0},n,scale) {
    const tint=light?'52,85,162':'175,221,255';
    for(let i=0;i<n;i++){
      const p=field[i];
      ctx.globalAlpha=.26+Math.cos(t*.87+p.phase)*.2+(.21*beat+.19*high)*p.z;
      disc(ctx,w*p.x,h*p.y,scale*(.8+p.z*1.65)*(1+.49*kick*p.z),light?'#5274a6':'#c2e7ff',true);
    }
    const cycle= t/3.1;
    for(let i=0;i<(preview?3:2);i++) {
      const a=preview?0.46+i*0.08:fract(cycle+0.5*i)*1.38;
      if(a>=1) continue;
      const p=field[preview?[18,10,39][i]:(Math.floor(cycle+i*0.5)*2+i)%field.length];
      const x=w*((preview?[0.55,0.9,0.32][i]:0.34+p.x*0.92)-0.49*a*a);
      const y=h*(0.04+0.40*p.y)+Math.min(w,h)*0.37*a*a;
      const d=Math.min(w*0.22,210*scale)*(.32+a*.7+.22*kick);
      const extent=d*(0.38+p.spin*0.22);
      const g=ctx.createLinearGradient(x,y,x+d,y-extent);
      g.addColorStop(0,'rgb('+tint+')');g.addColorStop(1,'rgba('+tint+',0)');
      ctx.globalAlpha=0.95*Math.sin(a*Math.PI);
      line(ctx,x,y,d,-extent,1.6*scale,g);
      disc(ctx,x,y,(8+5*beat)*scale,light?'#4d72ba':'#b4e5ff');
      ctx.globalAlpha*=0.2;
      line(ctx,x,y,d,-extent,4*scale,g);
    }
  }
  const drawing={
    rain_ripples:[drizzle,172], winter_snow:[snowfall,128], sakura_petals:[petals,48],
    fireflies:[lights,54],warm_embers:[lights,79],shooting_stars:[meteors,68]
  };
  function draw(id, env) {
    if (!drawing[id]) return;
    const [paint,count]=drawing[id], {ctx,w,h,preview,level}=env;
    const density=level==='soft'?0.55:level==='vivid'?1.42:1;
    const area=preview?0.72:Math.max(0.47,Math.min(1.22,Math.sqrt(w*h/1120000)));
    ctx.save();ctx.lineCap='round';
    paint(env,Math.round(count*area*density),preview?1.78:Math.max(0.82,Math.min(1.35,Math.min(w,h)/785)),id==='warm_embers');
    ctx.restore();
  }
  window.AttuneWeather={modes,draw};
})();
