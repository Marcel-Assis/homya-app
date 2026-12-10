(function(){
const TL=[['idle',3.4],['listen',2.8],['think',3.2],['speak',3.0],['done',2.4],['idle',1.6]];
const NOMES={idle:'Esperando',listen:'Ouvindo',think:'Pensando',speak:'Respondendo',done:'Pronto'};
const DESC={idle:'Respira devagar e pisca de vez em quando.',listen:'Inclina a cabeça, abre os olhos e o brilho pulsa com a sua voz.',think:'Olha para cima e o brilho dá voltas ao redor dela.',speak:'Os olhos acompanham o ritmo da resposta e o brilho cintila.',done:'Dá um pulinho, sorri com os olhos e o brilho estoura.'};
const TOT=TL.reduce((s,x)=>s+x[1],0);
const ease=x=>x<0?0:x>1?1:x*x*(3-2*x);const S=Math.sin,PI=Math.PI;
function blink(t,per=2.7,off=.4){const m=((t+off)%per);return m<.16?Math.abs(Math.cos(m/.16*PI)):1}
function st(n,t){const b={by:0,sx:1,sy:1,tilt:0,eh:22,ew:9,lx:0,ly:0,hap:0,stx:100,sty:36,sts:1,str:0,glow:.55,ring:0,burst:-1,orb:0,front:1};
 if(n==='idle'){const r=S(2*PI*t/3.2);Object.assign(b,{by:r*2.2,sy:1+r*.018,sx:1-r*.012,eh:22*blink(t),sts:1+.07*S(2*PI*t/1.6),str:4*S(2*PI*t/3.2),sty:36+r*1.5})}
 if(n==='listen'){const p=.5+.5*S(2*PI*t*1.6);Object.assign(b,{by:-3,tilt:-7,eh:26*blink(t,3.1,1.5),ew:10.5,ly:-2,sts:1.08+.14*p,glow:.55+.35*p,ring:1,stx:104,sty:34})}
 if(n==='think'){const a=2*PI*t/1.5;Object.assign(b,{lx:6*S(2*PI*t/2.4),ly:-6,eh:17,tilt:3*S(2*PI*t/2.4),orb:1,stx:100+72*Math.cos(a),sty:86+20*S(a),sts:.62,str:t*220,front:S(a)>0?1:0,glow:.75,by:1.5*S(2*PI*t/1.5)})}
 if(n==='speak'){const q=Math.abs(S(2*PI*t*2.1));Object.assign(b,{by:-q*4.5,sy:1-q*.03+.03*(1-q)*0,sx:1+q*.02,eh:20+5*Math.abs(S(2*PI*t*3.3)),ly:-1,sts:1+.22*Math.abs(S(2*PI*t*3)),str:t*60,glow:.6+.3*q})}
 if(n==='done'){const j=t<.65?S(PI*t/.65):0;const land=t>.65&&t<.95?S(PI*(t-.65)/.3):0;Object.assign(b,{by:-20*j+3*land,sy:1+.06*j-.08*land,sx:1-.04*j+.08*land,hap:ease(t/.25),sts:1.25-.25*ease((t-.6)/.8),str:t<1.2?t*300:360,burst:t<1.4?t/1.4:-1,glow:.9,sty:36-16*j})}
 return b}
function par(t){t=t%TOT;let acc=0;for(let i=0;i<TL.length;i++){const [n,d]=TL[i];if(t<acc+d){const tt=t-acc;const cur=st(n,tt);const B=.55;if(i>0&&tt<B){const [pn,pd]=TL[i-1];const pv=st(pn,pd+tt);const w=ease(tt/B);for(const k in cur)if(typeof cur[k]==='number'&&k!=='burst'&&k!=='front')cur[k]=pv[k]+(cur[k]-pv[k])*w;if(pn==='think'){cur.front=1}cur._w=w}return [cur,n]}acc+=d}}
const STAR='M0 -16C1.5 -4 4 -1.5 16 0 4 1.5 1.5 4 0 16 -1.5 4 -4 1.5 -16 0 -4 -1.5 -1.5 -4 0 -16z';
const V={
 classico:{nome:'Clássico',d:'O brilho em cima, como uma ideia acendendo.'},
 lado:{nome:'Brilho de lado',d:'O brilho preso de lado, como um enfeite. Mais charmoso.',stdx:36,stdy:12,sk:.8,rot:18},
 dentro:{nome:'Brilho por dentro',d:'O brilho mora dentro do vidro e acende por trás dos olhos.',inside:1},
 gota:{nome:'Gota com brilho',d:'Mais alta e macia, olhando para cima.',gota:1},
 dois:{nome:'Dois brilhos',d:'Um brilho grande e um pequeno, como o ícone de ideia.',dois:1},
 claro:{nome:'No modo claro',d:'Vidro claro e brilho mais forte para o fundo branco.',claro:1}};
function svg(p,v,id){v=v||{};const k=v.sk||1;const cl=v.claro;const gy=v.gota?1.14:1;
 const body=`<path d="M100 ${v.gota?50:62}C${v.gota?132:136} ${v.gota?50:62} 156 ${v.gota?82:84} 156 110 156 138 132 154 100 154 68 154 44 138 44 110 44 ${v.gota?82:84} ${v.gota?68:64} ${v.gota?50:62} 100 ${v.gota?50:62}z"`;
 const tr=`translate(100 154) translate(0 ${p.by}) rotate(${p.tilt}) scale(${p.sx} ${p.sy}) translate(-100 -154)`;
 const eyY=v.gota?118:108;let eyes='';
 for(const s of[-1,1]){const x=100+s*15+p.lx,y=eyY+p.ly;const h=p.eh*(1-p.hap*.9),w=p.ew;eyes+=`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${Math.max(h,1.5)}" rx="${Math.min(w/2,h/2)}" fill="url(#ey${id})" opacity="${1-p.hap}" filter="url(#eg${id})"/>`;
  if(p.hap>0)eyes+=`<path d="M${x-7} ${y+3}Q${x} ${y-8} ${x+7} ${y+3}" stroke="url(#ey${id})" stroke-width="4.5" fill="none" stroke-linecap="round" opacity="${p.hap}" filter="url(#eg${id})"/>`}
 let sx=p.stx+(v.stdx||0)*(1-p.orb),sy=p.sty+(v.stdy||0)*(1-p.orb)+(v.gota?-12*(1-p.orb):0);let ss=p.sts*k,sr=p.str+(v.rot||0);
 if(v.inside){sx=p.orb?sx:100;sy=p.orb?sy:84+(p.sty-36)*.5;ss=p.orb?ss:p.sts*.55}
 const star=(x,y,s,r,o=1)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" opacity="${o}"><path d="${STAR}" fill="none" stroke="url(#st${id})" stroke-width="${5/Math.max(s,.4)}" stroke-linejoin="round" filter="url(#sg${id})" opacity=".8"/><path d="${STAR}" fill="${cl?'#ffffffaa':'#ffffff10'}" stroke="url(#st${id})" stroke-width="${2.6/Math.max(s,.4)}" stroke-linejoin="round"/></g>`;
 let stars=star(sx,sy,ss,sr);if(v.dois)stars+=star(sx+24,sy-14+3*S(p.str/40),ss*.45,-sr*1.3,.95);
 let rings='';if(p.ring>.01){const T=window.__t||0;for(let i=0;i<3;i++){const f=((T*0.9+i/3)%1);rings+=`<ellipse cx="100" cy="110" rx="${60+f*40}" ry="${50+f*34}" fill="none" stroke="url(#st${id})" stroke-width="${2.2*(1-f)}" opacity="${p.ring*(1-f)*.8}"/>`}}
 let burst='';if(p.burst>=0){const f=ease(p.burst);for(let i=0;i<8;i++){const a=i/8*2*PI-PI/2,r1=18+f*38,r2=18+f*38+10*(1-f);burst+=`<line x1="${sx+Math.cos(a)*r1}" y1="${sy+Math.sin(a)*r1}" x2="${sx+Math.cos(a)*r2}" y2="${sy+Math.sin(a)*r2}" stroke="url(#st${id})" stroke-width="3" stroke-linecap="round" opacity="${1-f}"/>`}}
 const glass=cl?`<radialGradient id="gb${id}" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#F6F4F8"/><stop offset="1" stop-color="#ECE8F0"/></radialGradient>`:`<radialGradient id="gb${id}" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#26262c"/><stop offset=".6" stop-color="#17171b"/><stop offset="1" stop-color="#101013"/></radialGradient>`;
 const eyc=cl?['#3a2350','#5a2a6a']:['#F4F4F6','#E6E2EC'];
 const defs=`<defs>${glass}<linearGradient id="ey${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${eyc[0]}"/><stop offset="1" stop-color="${eyc[1]}"/></linearGradient><linearGradient id="st${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF9459"/><stop offset=".5" stop-color="#FF3D7F"/><stop offset="1" stop-color="#9059FF"/></linearGradient><filter id="sg${id}" x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation="5"/></filter><filter id="eg${id}" x="-200%" y="-100%" width="500%" height="300%"><feGaussianBlur stdDeviation="${cl?0:1.6}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter><filter id="bg${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter><linearGradient id="rim${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cl?'#00000012':'#ffffff2e'}"/><stop offset=".55" stop-color="${cl?'#00000008':'#ffffff0c'}"/><stop offset=".8" stop-color="#FF3D7F" stop-opacity=".55"/><stop offset="1" stop-color="#FF8A4C"/></linearGradient><clipPath id="cp${id}">${body}/></clipPath></defs>`;
 const halo=`<ellipse cx="100" cy="140" rx="58" ry="22" fill="url(#st${id})" opacity="${(cl?.3:.55)*p.glow}" filter="url(#bg${id})" transform="${tr}"/>`;
 const shadow=`<ellipse cx="100" cy="166" rx="${44-Math.max(0,-p.by)*0.8}" ry="6" fill="${cl?'#00000022':'#FF3D7F33'}" filter="url(#bg${id})"/>`;
 const behind=(!p.front&&p.orb>.5)?stars:'';const front=(p.front||p.orb<=.5)?stars:'';
 const inside=v.inside&&!p.orb?`<g clip-path="url(#cp${id})">${star(sx,sy,ss*2.2,sr,.35*p.glow)}</g>`:'';
 return defs+shadow+rings+halo+behind+`<g transform="${tr}">${body} fill="url(#gb${id})"/><g clip-path="url(#cp${id})" opacity="${cl?.35:.5}">${seda(window.__t||0,id)}</g>${body} fill="none" stroke="url(#rim${id})" stroke-width="1.6"/>${v.inside&&!p.orb?inside+star(sx,sy,ss,sr):''}${eyes}</g>`+(v.inside&&!p.orb?'':front)+burst}
function seda(t,id){let o='';for(let i=0;i<3;i++){const ph=t*.9+i*1.7,y=120+i*12;o+=`<path d="M30 ${y+8*Math.sin(ph)}C70 ${y-14+6*Math.sin(ph+1)} 110 ${y+16+6*Math.cos(ph)} 170 ${y-4+8*Math.sin(ph+2)}" stroke="url(#st${id})" stroke-width="${10-i*2.5}" fill="none" opacity="${.5-i*.12}" filter="url(#sg${id})"/>`}return o}
function frameUm(t){window.__t=t;const [p,n]=par(t);document.getElementById('um').style.setProperty('--a',(t*72)+'deg');
 document.getElementById('sv').innerHTML=svg(p,V.classico,'a');document.getElementById('mini').innerHTML=svg(p,V.classico,'b');
 document.getElementById('est').innerHTML=['idle','listen','think','speak','done'].map(k=>`<span class="${k===n?'on':''}">${NOMES[k]}</span>`).join('');
 document.getElementById('desc').textContent=DESC[n];document.getElementById('ph').textContent={idle:'Peça à Mya…',listen:'Monta uma rotina de limpeza…',think:'Pensando…',speak:'Montei 5 tarefas, a cada 2 dias.',done:'Pronto. Toque em Aplicar.'}[n]}
function frameGrade(t){window.__t=t;const [p,n]=par(t);const g=document.getElementById('grade');
 if(!g.dataset.ok){g.innerHTML='<h1>Variações do Seixo com brilho</h1><div class="lab" id="lab"></div>'+Object.entries(V).map(([k,v])=>`<div class="c ${v.claro?'cl':''}"><b>${v.nome}</b><p>${v.d}</p><svg id="g_${k}" width="300" height="300" viewBox="0 0 200 200"></svg></div>`).join('');g.dataset.ok=1}
 document.getElementById('lab').innerHTML=['idle','listen','think','speak','done'].map(k=>`<span style="font-size:20px;padding:6px 16px;border-radius:20px;border:1px solid #ffffff1f;${k===n?'background:#ECECEC;color:#0D0D0D':'color:#A8A8A8'}">${NOMES[k]}</span>`).join('');
 for(const k in V)document.getElementById('g_'+k).innerHTML=svg(p,V[k],k)}
window.TOT=TOT;

window.mya=(px,o={})=>{const v=Object.assign({},V[o.v||'classico'],o.extra||{});const id='m'+Math.random().toString(36).slice(2,7);window.__t=o.t||1;const [p]=[st(o.e||'idle',o.t||1)];if(o.claro)v.claro=1;return `<svg width="${px}" height="${px}" viewBox="${o.crop?'30 10 140 165':'0 0 200 200'}" aria-hidden="true" style="flex:none;overflow:visible">${svg(p,v,id)}</svg>`};
window.MYA_V=V;})();