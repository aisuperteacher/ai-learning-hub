"use strict";
function latexToMathML(source){
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const m=(tag,x,attr="")=>"<"+tag+(attr?" "+attr:"")+">"+x+"</"+tag+">";
const row=x=>m("mrow",x);
const op=x=>m("mo",esc(x));
const names={alpha:"α",beta:"β",gamma:"γ",Gamma:"Γ",Delta:"Δ",delta:"δ",theta:"θ",phi:"φ",omega:"ω",rho:"ρ",sigma:"σ",pi:"π",lambda:"λ",mu:"μ",infty:"∞",sum:"∑",prod:"∏",lim:"lim",to:"→",in:"∈",notin:"∉",subset:"⊂",cup:"∪",cap:"∩",le:"≤",leq:"≤",ge:"≥",geq:"≥",ne:"≠",neq:"≠",pm:"±",times:"×",cdot:"·",ldots:"…",cdots:"⋯",dots:"…",Longleftrightarrow:"⟺",Leftrightarrow:"⇔",Rightarrow:"⇒",approx:"≈",equiv:"≡",circ:"∘",int:"∫",partial:"∂",nabla:"∇"};
const fns=new Set(["sin","cos","tan","cot","sec","csc","arcsin","arccos","arctan","sinh","cosh","tanh","log","ln","exp","max","min","lim"]);
function parse(input){
 let s=input,i=0;
 function skip(){while(i<s.length&&/\s/.test(s[i]))i++;}
 function groupRaw(open="{",close="}"){skip();if(s[i]!==open){return i<s.length?s[i++]:"";}i++;let level=1,j=i;while(i<s.length&&level){if(s[i]===open)level++;if(s[i]===close)level--;if(level===0)break;i++;}const v=s.slice(j,i);if(s[i]===close)i++;return v;}
 function arg(){skip();if(s[i]==="{"){return row(parse(groupRaw()));}return atom();}
 function atom(){
  skip();if(i>=s.length)return "";
  const c=s[i++];
  if(c==="{"){i--;return row(parse(groupRaw()));}
  if(c==="\\"){
   if(i>=s.length)return "";
   if(!/[A-Za-z]/.test(s[i])){const k=s[i++];if(k===" "||k===","||k===";"||k==="!"||k===":")return '<mspace width="0.18em"/>';if(k==="\\")return '<mspace width="0.4em"/>';return op(k);}
   let j=i;while(i<s.length&&/[A-Za-z]/.test(s[i]))i++;const cmd=s.slice(j,i);
   if(cmd==="left"||cmd==="right")return atom();
   if(cmd==="quad"||cmd==="qquad")return '<mspace width="'+(cmd==="quad"?"1em":"2em")+'"/>';
   if(cmd==="frac"||cmd==="dfrac"||cmd==="tfrac")return m("mfrac",arg()+arg());
   if(cmd==="binom")return row(op("(")+m("mfrac",arg()+arg(),'linethickness="0"')+op(")"));
   if(cmd==="sqrt"){skip();let deg=null;if(s[i]==="[")deg=row(parse(groupRaw("[","]")));const a=arg();return deg?m("mroot",a+deg):m("msqrt",a);}
   if(cmd==="text")return m("mtext",esc(groupRaw()));
   if(cmd==="mathbb"||cmd==="mathbf"||cmd==="mathrm"||cmd==="mathcal"){
     const variant=cmd==="mathbb"?"double-struck":cmd==="mathbf"?"bold":cmd==="mathcal"?"script":"normal";
     const raw=groupRaw();return m("mi",esc(raw),'mathvariant="'+variant+'"');
   }
   if(fns.has(cmd))return m("mi",cmd,'mathvariant="normal"');
   if(names[cmd])return (["alpha","beta","gamma","Gamma","Delta","delta","theta","phi","omega","rho","sigma","pi","lambda","mu"].includes(cmd)?m("mi",names[cmd]):op(names[cmd]));
   return m("mtext",esc("\\"+cmd));
  }
  if(/[0-9]/.test(c)){let n=c;while(i<s.length&&/[0-9.]/.test(s[i]))n+=s[i++];return m("mn",n);}
  if(/[A-Za-z]/.test(c))return m("mi",c);
  if(c==="&")return '<mspace width="0.35em"/>';
  if(c==="}"||c==="^"||c==="_")return op(c);
  return op(c);
 }
 let result="";
 while(i<s.length){
  skip();if(i>=s.length)break;
  let a=atom(),sub=null,sup=null;
  skip();
  while(i<s.length&&(s[i]==="^"||s[i]==="_")){
   const mark=s[i++];const v=arg();if(mark==="^")sup=v;else sub=v;skip();
  }
  if(sub!==null&&sup!==null)a=m("msubsup",a+sub+sup);
  else if(sub!==null)a=m("msub",a+sub);
  else if(sup!==null)a=m("msup",a+sup);
  result+=a;
 }
 return result;
}
const re=/\\begin\{cases\}([\s\S]*?)\\end\{cases\}/;
const c=source.match(re);let body;
if(c){
 const before=source.slice(0,c.index),after=source.slice(c.index+c[0].length);
 const rows=c[1].split(/\\\\/).map(r=>m("mtr",r.split("&").map(cell=>m("mtd",row(parse(cell)))).join("")));
 body=parse(before)+op("{")+m("mtable",rows.join(""),'columnalign="left left" rowspacing="0.5em"')+parse(after);
}else body=parse(source);
return '<math xmlns="http://www.w3.org/1998/Math/MathML" display="block" aria-label="'+esc(source)+'">'+row(body)+"</math>";
}
function drawCourseVisuals(){
const targets=[...document.querySelectorAll("[data-chapter-visual]")];
const pi=Math.PI;
const plots={
 "00-06":[{title:"绝对值与数轴距离",x:[-4,4],y:[-1,5],lines:[["y=|x|",x=>Math.abs(x)]]}],
 "01-03":[{title:"两个套餐在 (20,90) 相交",x:[0,40],y:[0,160],lines:[["A=30+3x",x=>30+3*x],["B=60+1.5x",x=>60+1.5*x]]}],
 "01-04":[{title:"判别式对应的三种零点情形",x:[-3,3],y:[-5,8],lines:[["x²−4",x=>x*x-4],["x²",x=>x*x],["x²+1",x=>x*x+1]]}],
 "01-05":[{title:"二次不等式的符号区间",x:[-4,5],y:[-4,14],lines:[["(x−2)(x+1)",x=>(x-2)*(x+1)]]}],
 "01-06":[{title:"根式方程：真实交点只有 x=4",x:[-5,7],y:[-5,7],lines:[["√(x+5)",x=>x>=-5?Math.sqrt(x+5):NaN],["x−1",x=>x-1]]}],
 "02-01":[{title:"注水过程：每个输入时间对应一个水量",x:[0,10],y:[0,32],lines:[["V=10+2t",x=>10+2*x]]}],
 "02-02":[{title:"常数、正比例与一次函数",x:[-4,10],y:[-8,28],lines:[["y=8",x=>8],["y=2x",x=>2*x],["y=2x+8",x=>2*x+8],["y=x+14",x=>x+14]]}],
 "02-03":[{title:"固定周长的面积：顶点即最大值",x:[0,12],y:[0,40],lines:[["S=x(12−x)",x=>x*(12-x)]]}],
 "02-04":[{title:"双曲线的分支与渐近线",x:[-6,6],y:[-8,8],lines:[["4/x",x=>4/x],["2+5/(x−1)",x=>2+5/(x-1)]],breaks:[0,1]}],
 "02-05":[{title:"同一输入下不同指数的增长",x:[0,3],y:[0,10],lines:[["x²",x=>x*x],["x³",x=>x*x*x],["√x",x=>Math.sqrt(x)],["1/x",x=>1/x]],breaks:[0]}],
 "02-06":[{title:"指数增长、衰减与线性基准",x:[-3,4],y:[-6,17],lines:[["2ˣ",x=>2**x],["(1/2)ˣ",x=>0.5**x],["2x+1",x=>2*x+1]]}],
 "02-07":[{title:"指数与对数关于 y=x 对称",x:[-3,8],y:[-3,8],lines:[["2ˣ",x=>2**x],["log₂x",x=>x>0?Math.log2(x):NaN],["y=x",x=>x]],breaks:[0]}],
 "02-08":[{title:"正弦与余弦的周期",x:[-2*pi,2*pi],y:[-1.5,1.5],lines:[["sin x",Math.sin],["cos x",Math.cos]],ticks:"pi"},{title:"正切的间断与周期",x:[-pi,pi],y:[-4,4],lines:[["tan x",Math.tan]],breaks:[-pi/2,pi/2],ticks:"pi"}],
 "02-09":[{title:"三种反三角函数的主值",x:[-3,3],y:[-2,3.4],lines:[["arcsin x",x=>Math.asin(x)],["arccos x",x=>Math.acos(x)],["arctan x",x=>Math.atan(x)]]}],
 "02-10":[{title:"绝对值与 ReLU 的折角",x:[-4,4],y:[-1,5],lines:[["|x|",Math.abs],["max(0,x)",x=>Math.max(0,x)]]},{title:"配送费用的分段规则",x:[0,9],y:[0,24],lines:[["f(x)",x=>x<=3?10:10+2*(x-3)]]}],
 "02-11":[{title:"平移后的抛物线",x:[-3,6],y:[-1,14],lines:[["x²",x=>x*x],["(x−2)²+3",x=>(x-2)**2+3]]},{title:"限制定义域后的反函数",x:[0,5],y:[0,5],lines:[["x²",x=>x*x],["√x",Math.sqrt],["y=x",x=>x]]}],
 "02-13":[{title:"双曲函数的形状与有界性",x:[-2.5,2.5],y:[-5,7],lines:[["sinh x",Math.sinh],["cosh x",Math.cosh],["tanh x",Math.tanh]]}],
 "03-02":[{title:"等差项与累计和（只在整数 n 取值）",x:[1,10],y:[0,350],lines:[["aₙ",n=>10+5*(n-1)],["Sₙ",n=>n*(20+5*(n-1))/2]],discrete:true}],
 "03-03":[{title:"几何级数的部分和趋近于 2",x:[1,10],y:[0,2.2],lines:[["aₙ",n=>0.5**(n-1)],["Sₙ",n=>2*(1-0.5**n)]],discrete:true}],
 "04-03":[{title:"n=10 时组合数关于中间对称",x:[0,10],y:[0,270],lines:[["C(10,k)",k=>{let s=1;for(let j=1;j<=k;j++)s=s*(11-j)/j;return s}]],discrete:true}],
 "04-07":[{title:"合法路径不能低于 0",x:[0,4],y:[-2,3],lines:[["(())",i=>[0,1,2,1,0][i]],["())(",i=>[0,1,0,-1,0][i]]],discrete:true,join:true}]
};
const colors=["#225f89","#ad5b27","#16836a","#7756ab"];
const ns="http://www.w3.org/2000/svg";
function el(tag,attrs={},content=""){const e=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,String(v)));if(content!=="")e.textContent=content;return e;}
function makeChart(p){
const card=document.createElement("div");card.className="math-chart";
const heading=document.createElement("strong");heading.textContent=p.title;card.append(heading);
const W=640,H=280,L=62,R=18,T=18,B=40;
const [xmin,xmax]=p.x,[ymin,ymax]=p.y;
const X=x=>L+(x-xmin)/(xmax-xmin)*(W-L-R),Y=y=>H-B-(y-ymin)/(ymax-ymin)*(H-T-B);
const svg=el("svg",{viewBox:`0 0 ${W} ${H}`,role:"img","aria-label":p.title});
const f=n=>Math.abs(n)<1e-9?"0":Number(n.toFixed(2)).toString();
for(let j=0;j<=5;j++){let x=xmin+(xmax-xmin)*j/5,y=ymin+(ymax-ymin)*j/5;svg.append(el("line",{x1:X(x),x2:X(x),y1:T,y2:H-B,stroke:"#dde4e8","stroke-width":1}),el("line",{x1:L,x2:W-R,y1:Y(y),y2:Y(y),stroke:"#dde4e8","stroke-width":1}),el("text",{x:X(x),y:H-B+18,"text-anchor":"middle","font-size":11,fill:"#53616a"},f(x)),el("text",{x:L-8,y:Y(y)+4,"text-anchor":"end","font-size":11,fill:"#53616a"},f(y)));}
if(ymin<=0&&ymax>=0)svg.append(el("line",{x1:L,x2:W-R,y1:Y(0),y2:Y(0),stroke:"#6a7780","stroke-width":1.3}));
if(xmin<=0&&xmax>=0)svg.append(el("line",{x1:X(0),x2:X(0),y1:T,y2:H-B,stroke:"#6a7780","stroke-width":1.3}));
const clip=el("clipPath",{id:"plot-"+Math.random().toString(36).slice(2)});clip.append(el("rect",{x:L,y:T,width:W-L-R,height:H-T-B}));const defs=el("defs");defs.append(clip);svg.append(defs);
const layer=el("g",{"clip-path":"url(#"+clip.id+")"});svg.append(layer);
for(const b of p.breaks||[]){if(b>xmin&&b<xmax)layer.append(el("line",{x1:X(b),x2:X(b),y1:T,y2:H-B,stroke:"#a1adb2","stroke-dasharray":"5 4"}));}
const legend=document.createElement("div");legend.className="plot-legend";
p.lines.forEach(([name,fn],k)=>{
const col=colors[k%colors.length],N=p.discrete?Math.floor(xmax)-Math.ceil(xmin):650;
let path="",last=null;
for(let j=0;j<=N;j++){
let x=p.discrete?Math.ceil(xmin)+j:xmin+(xmax-xmin)*j/N;
let y=fn(x);
if(!Number.isFinite(y)||y<ymin-1||y>ymax+1){last=null;continue;}
let crosses=last&&(p.breaks||[]).some(b=>last.x<b&&x>=b);
const segment=last&&!crosses&&(Math.abs(y-last.y)<(ymax-ymin)*.7||p.discrete);
if(!p.discrete||p.join)path+=(segment?"L":"M")+X(x).toFixed(2)+" "+Y(y).toFixed(2)+" ";
if(p.discrete)layer.append(el("circle",{cx:X(x),cy:Y(y),r:4,fill:col}));
last={x,y};
}
if(path)layer.append(el("path",{d:path,fill:"none",stroke:col,"stroke-width":2.4,"stroke-linecap":"round","stroke-linejoin":"round"}));
const tag=document.createElement("span"),mark=document.createElement("i");mark.style.backgroundColor=col;tag.append(mark,document.createTextNode(name));legend.append(tag);
});
card.append(svg,legend);return card;
}
targets.forEach(t=>{
const id=t.dataset.chapterVisual;
if(id==="02-12"){
const c=document.createElement("div");c.className="math-chart";const label=document.createElement("strong");label.textContent="等值线 z=x²+y²：半径 1、2、3";c.append(label);
const svg=el("svg",{viewBox:"0 0 400 300",role:"img","aria-label":"三个同心圆表示二元函数等值线"});svg.append(el("line",{x1:45,x2:355,y1:150,y2:150,stroke:"#78909c"}),el("line",{x1:200,x2:200,y1:10,y2:290,stroke:"#78909c"}));[1,2,3].forEach((r,i)=>{svg.append(el("circle",{cx:200,cy:150,r:r*40,stroke:colors[i],fill:"none","stroke-width":2.2}),el("text",{x:205+r*40,y:145,"font-size":13,fill:colors[i]},`z=${r*r}`));});svg.append(el("text",{x:360,y:145,"font-size":12},"x"),el("text",{x:207,y:15,"font-size":12},"y"));c.append(svg);t.append(c);
}
for(const p of plots[id]||[])t.append(makeChart(p));
if(id==="04-02"||id==="04-03"||id==="04-04"){
const card=document.createElement("div");card.className="math-chart";card.innerHTML='<strong>实验：比较有序与无序、不重复与重复</strong><div class="controls"><label>元素种类 n <input type="number" min="1" max="30" step="1" value="5" class="n"></label><label>选择数 m <input type="number" min="0" max="30" step="1" value="2" class="m"></label></div><div class="result" aria-live="polite"></div><p class="footnote">n、m 只允许非负整数，此处限制范围以方便观察；选择数为 0 时空选择计 1。</p>';
const n=card.querySelector(".n"),m=card.querySelector(".m"),r=card.querySelector(".result");
function comb(a,b){if(b<0||b>a)return 0n;b=Math.min(b,a-b);let z=1n;for(let i=1;i<=b;i++)z=z*BigInt(a-b+i)/BigInt(i);return z;}
function update(){let a=Number(n.value),b=Number(m.value);if(!Number.isInteger(a)||!Number.isInteger(b)||a<1||a>30||b<0||b>30){r.textContent="请输入合法整数";return;}let perm=1n;if(b>a)perm=0n;else for(let i=0;i<b;i++)perm*=BigInt(a-i);r.textContent=`有序不重复 A：${perm}；无序不重复 C：${comb(a,b)}；有序可重复：${BigInt(a)**BigInt(b)}；无序可重复：${comb(a+b-1,b)}。`;}
n.addEventListener("input",update);m.addEventListener("input",update);update();t.append(card);
}
});
}
(()=>{for(const e of document.querySelectorAll("[data-latex]")){try{e.innerHTML=latexToMathML(e.dataset.latex);}catch{e.classList.add("math-fallback");}}drawCourseVisuals();const checks=[...document.querySelectorAll(".self-check")],id=document.body.dataset.chapter,key="math-foundations-"+id+"-self-check-v1";let saved=[];try{saved=JSON.parse(localStorage.getItem(key)||"[]");}catch{}checks.forEach((e,i)=>{e.checked=saved[i]===true;e.addEventListener("change",()=>{try{localStorage.setItem(key,JSON.stringify(checks.map(x=>x.checked)));}catch{}});});})();
