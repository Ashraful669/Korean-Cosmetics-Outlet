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
