(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,saver=navigator.connection&&navigator.connection.saveData;
const start=v=>{const p=v.play();if(p)p.catch(()=>{})};
const hero=$('.hero');

/* header */
new IntersectionObserver(([e])=>$('#bar').classList.toggle('on',!e.isIntersecting),{rootMargin:'-70px 0px 0px'}).observe(hero);
const navs=$$('.nav nav a');
const spy=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)navs.forEach(a=>a.classList.toggle('now',a.hash==='#'+e.target.id))}),{rootMargin:'-45% 0px -50%'});
$$('section,footer').forEach(s=>spy.observe(s));

/* opening: four films, the title follows the cut */
const T=[[0,'The Elevator','safajal-campaign'],[2.6,'Polar Bears','polar-bear'],[5.2,'The Treasure Map','square-one'],[7.84,'The Teaser','samrina-teaser']];
const reel=$('#reel'),pause=$('#pause'),now=$('#now'),ticks=$$('.ctl i');let held=calm||saver,cur=0;
const label=()=>pause.textContent=held?'Play':'Pause';
const run=()=>{if(!reel.src)reel.src='video/hero'+(innerWidth<innerHeight?'-tall':'')+'.mp4';start(reel)};
reel.addEventListener('playing',()=>reel.classList.add('on'));
const cut=()=>{let n=0;T.forEach((t,i)=>{if(reel.currentTime>=t[0]-.04)n=i});if(n===cur)return;cur=n;$('#nowt').textContent=T[n][1];now.href=$('#f-'+T[n][2]).href;ticks.forEach((x,i)=>x.classList.toggle('on',i===n))};
if(reel.requestVideoFrameCallback){const f=()=>{cut();reel.requestVideoFrameCallback(f)};reel.requestVideoFrameCallback(f)}else reel.addEventListener('timeupdate',cut);
label();if(!held)run();
pause.onclick=()=>{held=!held;held?reel.pause():run();label()};
new IntersectionObserver(([e])=>{if(!e.isIntersecting)reel.pause();else if(!held)run()}).observe(hero);

/* moving previews: on hover with a mouse, on scroll with a finger */
if(!calm&&!saver){
  const go=v=>{if(!v.src)v.src=v.dataset.src;v.onplaying=()=>v.classList.add('on');start(v)},stop=v=>{v.pause();v.classList.remove('on')};
  const vids=$$('.fr video');
  if(matchMedia('(hover:hover)').matches)vids.forEach(v=>{const f=v.closest('.film');f.addEventListener('mouseenter',()=>go(v));f.addEventListener('mouseleave',()=>stop(v));f.addEventListener('focus',()=>go(v));f.addEventListener('blur',()=>stop(v))});
  else{const o=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting?go(e.target):stop(e.target)),{threshold:.7});vids.forEach(v=>o.observe(v))}
}

/* filters: one large frame, two halves, then thirds, with no gaps left at the end */
const vs=$('#vs'),films=$$('.film',vs),more=$('.all'),base=films.map(f=>f.className);
const size=(i,n)=>{if(i===0)return'wf';if(i<3)return n===2?'wf':'wh';const r=(n-3)%3,last=n-i;if(r===1&&last===1)return'wf';if(r===2&&last<=2)return'wh';return'wt'};
const setF=k=>{
  $$('.filt button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===k));
  if(k==='all'){films.forEach((f,i)=>{f.hidden=false;f.className=base[i]});vs.classList.remove('open');more.hidden=false;return}
  const on=films.filter(f=>f.dataset.g.split(' ').includes(k));
  films.forEach(f=>{f.hidden=!on.includes(f)});on.forEach((f,i)=>f.className='film '+size(i,on.length));more.hidden=true;
};
$$('.filt button').forEach(b=>b.onclick=()=>setF(b.dataset.f));
$('#all').onclick=()=>{vs.classList.add('open');more.hidden=true;$('.ex',vs).focus({preventScroll:true})};

/* player: moves through the films that are showing, videos and reels kept apart */
const dlg=$('#player'),stage=$('#p-stage');let list=[],at=0,pushed=false;
const show=i=>{
  at=(i+list.length)%list.length;const a=list[at],f=document.createElement('iframe');
  $('#p-title').textContent=$('.cap b',a).textContent;$('#p-who').textContent=$('.cap i',a).textContent;$('#p-yt').href=a.href;stage.classList.toggle('v','tall'in a.dataset);
  f.src='https://www.youtube-nocookie.com/embed/'+a.dataset.yt+'?autoplay=1&rel=0&playsinline=1'+(a.dataset.end?'&end='+a.dataset.end:'');
  f.title=$('.cap b',a).textContent;f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';
  stage.replaceChildren(f);history.replaceState(history.state,'','#film='+a.dataset.film);
};
const open=a=>{
  list=$$('[data-film]',a.closest('.vs,.rs')).filter(x=>!x.hidden);
  if(!dlg.open){history.pushState({film:1},'');pushed=true;dlg.showModal();document.body.classList.add('lock');reel.pause()}
  show(list.indexOf(a));
};
const plain=e=>!(e.metaKey||e.ctrlKey||e.shiftKey||e.button);
if(!window.PREVIEW){
  $$('[data-film]').forEach(a=>a.addEventListener('click',e=>{if(plain(e)){e.preventDefault();open(a)}}));
  now.addEventListener('click',e=>{if(plain(e)){e.preventDefault();open($('#f-'+T[cur][2]))}});
  const m=location.hash.match(/^#film=([\w-]+)$/),a=m&&$('#f-'+m[1]);
  if(m)history.replaceState(null,'',location.pathname);
  if(a&&a.dataset.film)open(a);
}
dlg.addEventListener('close',()=>{stage.replaceChildren();document.body.classList.remove('lock');if(pushed){pushed=false;history.back()}if(!held&&hero.getBoundingClientRect().bottom>0)run();if(list[at])list[at].focus({preventScroll:true})});
addEventListener('popstate',()=>{if(dlg.open){pushed=false;dlg.close()}});
$('#p-close').onclick=()=>dlg.close();$('#p-prev').onclick=()=>show(at-1);$('#p-next').onclick=()=>show(at+1);
dlg.addEventListener('keydown',e=>{if(e.key==='ArrowRight')show(at+1);if(e.key==='ArrowLeft')show(at-1)});
stage.addEventListener('click',e=>{if(e.target===stage)dlg.close()});

/* email */
$('#copy').onclick=async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText('asadsaghir667@gmail.com');b.textContent='Copied'}catch{getSelection().selectAllChildren($('#mail'));b.textContent='Selected, now copy'}setTimeout(()=>b.textContent='Copy email',2200)};
})();
