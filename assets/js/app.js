// Korean Cosmetics Outlet — search + cart (order via Facebook inbox)
const cart=[];
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
function renderCart(){
  $('#cartCount').textContent=cart.length;
  const box=$('#cartItems');
  if(!cart.length){box.innerHTML='<p>কার্ট খালি। প্রোডাক্টে “কার্টে যোগ করুন” চাপুন।</p>';$('#cartTotal').textContent='';return;}
  box.innerHTML=cart.map((c,i)=>`<div class="cart-item"><span>${c.name}</span><span><b>৳${c.price.toLocaleString()}</b> <button data-rm="${i}">বাদ দিন</button></span></div>`).join('');
  $('#cartTotal').textContent='মোট: ৳'+cart.reduce((a,c)=>a+c.price,0).toLocaleString()+' (ডেলিভারি চার্জ ছাড়া)';
  $$('[data-rm]').forEach(b=>b.onclick=()=>{cart.splice(+b.dataset.rm,1);renderCart();});
}
$$('[data-add]').forEach(b=>b.onclick=()=>{cart.push({name:b.dataset.add,price:+b.dataset.price});renderCart();
  b.textContent='✓ যোগ হয়েছে';setTimeout(()=>b.textContent='কার্টে যোগ করুন',1200);});
$('#cartBtn').onclick=()=>{$('#drawer').hidden=false;renderCart();};
$('#drawerClose').onclick=()=>$('#drawer').hidden=true;
$('#drawer').addEventListener('click',e=>{if(e.target.id==='drawer')e.target.hidden=true;});
$('#copyOrder').onclick=async()=>{
  if(!cart.length)return;
  const text='আসসালামু আলাইকুম, আমি অর্ডার করতে চাই:\n'+cart.map(c=>`• ${c.name} — ৳${c.price}`).join('\n')
    +`\nমোট: ৳${cart.reduce((a,c)=>a+c.price,0)} (ডেলিভারি চার্জ ছাড়া)\nপ্রোমো কোড: NEWYEAR10`;
  try{await navigator.clipboard.writeText(text);$('#copyOrder').textContent='✓ কপি হয়েছে — ইনবক্সে পেস্ট করুন';}
  catch(e){$('#copyOrder').textContent='কপি হয়নি — ইনবক্সে প্রোডাক্টের নাম লিখুন';}
};
$('#search').addEventListener('input',e=>{
  const q=e.target.value.trim().toLowerCase();let visible=0;
  $$('.card').forEach(c=>{const show=!q||c.dataset.name.includes(q);c.style.display=show?'':'none';if(show)visible++;});
  $$('.cat-section').forEach(s=>{s.style.display=[...s.querySelectorAll('.card')].some(c=>c.style.display!=='none')?'':'none';});
  $('#noResult').hidden=visible>0;
  if(q)document.getElementById('products').scrollIntoView({behavior:'smooth'});
});
renderCart();

/* ===== 3D tilt, parallax, reveal (31 Dec 2026) ===== */
(function(){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduced) return;
  const fine=matchMedia('(pointer: fine)').matches;
  // Tilt with shine tracking
  function addTilt(el,max){
    let raf=0;
    el.addEventListener('pointermove',e=>{
      if(e.pointerType==='touch') return;
      const r=el.getBoundingClientRect();
      const x=(e.clientX-r.left)/r.width, y=(e.clientY-r.top)/r.height;
      cancelAnimationFrame(raf);
      raf=requestAnimationFrame(()=>{
        el.classList.add('tilting');
        el.style.transform=`rotateX(${((0.5-y)*max).toFixed(2)}deg) rotateY(${((x-0.5)*max).toFixed(2)}deg) translateY(-4px)`;
        el.style.setProperty('--mx',(x*100)+'%'); el.style.setProperty('--my',(y*100)+'%');
      });
    });
    el.addEventListener('pointerleave',()=>{cancelAnimationFrame(raf);el.classList.remove('tilting');el.style.transform='';});
  }
  if(fine){
    $$('.card').forEach(el=>addTilt(el,9));
    $$('.tile,.offer-card').forEach(el=>addTilt(el,8));
    const hero=$('.hero'); if(hero) addTilt(hero,3.5);
  }
  // Hero parallax on scroll (throttled)
  const heroImg=document.querySelector('.hero img'); let ticking=false;
  addEventListener('scroll',()=>{
    if(ticking||!heroImg) return; ticking=true;
    requestAnimationFrame(()=>{
      const y=Math.min(scrollY,600);
      heroImg.style.setProperty('--parallax',(y*0.06)+'px');
      ticking=false;
    });
  },{passive:true});
  // Scroll reveal
  const io=new IntersectionObserver(es=>es.forEach(en=>{
    if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target);}
  }),{threshold:0.08,rootMargin:'0px 0px -30px 0px'});
  $$('.card,.tile,.offer-card,.trust div,.why-grid div,.feat,.sec-head').forEach(el=>{
    el.classList.add('reveal'); io.observe(el);
  });
  // Featured strip: centre card pops in 3D while scrolling
  const strip=$('.strip3d');
  if(strip){
    const update=()=>{
      const mid=strip.getBoundingClientRect().left+strip.clientWidth/2;
      $$('.feat').forEach(f=>{
        const r=f.getBoundingClientRect();
        const d=Math.max(-1,Math.min(1,(r.left+r.width/2-mid)/(strip.clientWidth/2)));
        f.style.transform=`rotateY(${(-d*26).toFixed(1)}deg) scale(${(1-Math.abs(d)*0.10).toFixed(3)}) translateZ(${(1-Math.abs(d))*26}px)`;
        f.style.opacity=(1-Math.abs(d)*0.25).toFixed(2);
      });
    };
    let sraf=0;
    strip.addEventListener('scroll',()=>{cancelAnimationFrame(sraf);sraf=requestAnimationFrame(update);},{passive:true});
    addEventListener('resize',update); update();
  }
})();

/* Product image slider: swipe (touch + touchpad horizontal), arrows, dots */
$$('[data-slider]').forEach(box=>{
  const track=box.querySelector('.slides'), dots=[...box.querySelectorAll('.dot')];
  const total=track.children.length; let idx=0, startX=null, startY=null, wheelLock=0;
  const go=i=>{idx=Math.max(0,Math.min(total-1,i));track.style.transform=`translateX(${-idx*100}%)`;
    dots.forEach((d,k)=>d.classList.toggle('active',k===idx));
    const hint=box.querySelector('.slide-hint'); if(hint)hint.style.display=idx?'none':'';};
  box.querySelector('.next').addEventListener('click',e=>{e.stopPropagation();go(idx+1);});
  box.querySelector('.prev').addEventListener('click',e=>{e.stopPropagation();go(idx-1);});
  dots.forEach((d,k)=>d.addEventListener('click',e=>{e.stopPropagation();go(k);}));
  box.addEventListener('pointerdown',e=>{startX=e.clientX;startY=e.clientY;});
  box.addEventListener('pointerup',e=>{
    if(startX===null)return;
    const dx=e.clientX-startX, dy=e.clientY-startY; startX=null;
    if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.4) go(idx+(dx<0?1:-1));
  });
  box.addEventListener('wheel',e=>{
    if(Math.abs(e.deltaX)>Math.abs(e.deltaY)&&Math.abs(e.deltaX)>18){
      e.preventDefault();
      const now=Date.now(); if(now-wheelLock<450)return; wheelLock=now;
      go(idx+(e.deltaX>0?1:-1));
    }
  },{passive:false});
  go(0);
});
