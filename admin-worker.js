// Korean Cosmetics Outlet — Admin Dashboard (Cloudflare Worker, single file)
// Project: kco-admin  ->  https://kco-admin.<your-account-subdomain>.workers.dev
// Auth (either option):
//   A) First-run setup (recommended): bind KV as `DB_KV`, open the Worker URL,
//      create Unique ID + password once at /setup. PBKDF2 hash + generated
//      session secret are stored in KV key `admin_auth`; setup then disables.
//   B) Secrets (Worker Settings > Variables and Secrets, or `wrangler secret put`):
//      ADMIN_ID, ADMIN_PASSWORD_HASH (PBKDF2: pbkdf2$iterations$saltHex$hashHex,
//      generate: node scripts/hash-password-pbkdf2.js "your-password"), SESSION_SECRET
//      Env secrets, when all three are present, take precedence over KV auth.
// Optional publish secrets: GITHUB_TOKEN, GITHUB_REPO (owner/repo), GITHUB_BRANCH, CONFIG_PATH
// Storage: D1 binding `DB` if present, else KV binding `DB_KV`, else in-memory seed
//   (in-memory resets on isolate restart — bind KV/D1 for persistence, see DEPLOY.md).
const HTML = "<!doctype html><html lang=\"bn\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>Korean Cosmetics Outlet — Dashboard</title><style>*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;background:#f4f7f5;color:#17352b}\n.login{min-height:100vh;display:grid;place-items:center;background:linear-gradient(135deg,#0b4f42,#12876f)}\n.login form{background:#fff;padding:32px;border-radius:16px;width:min(360px,92vw);display:grid;gap:12px}\nlabel{display:grid;gap:4px;font-size:14px}input,select,textarea{padding:9px;border:1px solid #cbd5d1;border-radius:8px;width:100%}\nbutton{background:#0b7a5c;color:#fff;border:0;padding:10px 14px;border-radius:9px;cursor:pointer}\nbutton.ghost{background:#e6efec;color:#17352b}button.danger{background:#c0392b}.err{color:#c0392b}\n#app{display:flex;min-height:100vh}aside{width:220px;background:#0b4f42;color:#fff;padding:18px;display:flex;flex-direction:column;gap:8px}\naside nav{display:grid;gap:6px}aside nav button{background:transparent;text-align:left}aside nav button.on{background:#12876f}\nmain{flex:1;padding:22px;overflow:auto}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:14px}\n.card{background:#fff;border-radius:14px;padding:16px;box-shadow:0 2px 10px #0001}.card b{font-size:26px}\ntable{width:100%;border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden}\ntd,th{padding:8px;border-bottom:1px solid #e5ece9;text-align:left;font-size:14px}td input{padding:5px}\n.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px}canvas{background:#fff;border-radius:14px;width:100%}\n@media(max-width:760px){#app{flex-direction:column}aside{width:100%}}\n</style></head><body>\n<div id=\"login\" class=\"login\"><form id=\"loginForm\"><h1>কোরিয়ান কসমেটিকস আউটলেট</h1><p>Admin Dashboard Login</p>\n<label>Unique ID<input id=\"lid\" autocomplete=\"username\" required></label>\n<label>Password<input id=\"lpw\" type=\"password\" autocomplete=\"current-password\" required></label>\n<button>Login</button><p id=\"lerr\" class=\"err\"></p></form></div>\n<div id=\"app\" hidden><aside><h2>KCO Dashboard</h2><nav id=\"nav\"></nav>\n<button id=\"publish\">🚀 Publish to Website</button><button id=\"logout\">Logout</button><p id=\"msg\"></p></aside>\n<main id=\"main\"></main></div>\n<script>let DB=null,view='overview';\nconst $=s=>document.querySelector(s), main=$('#main');\nconst esc=s=>String(s??'').replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]));\nconst sale=p=>Math.round(p.regularPrice*(1-(p.discountPercent||0)/100));\nasync function api(path,opt){const r=await fetch(path,opt);const d=await r.json();if(!r.ok)throw new Error(d.error||r.status);return d;}\nasync function save(){await api('/api/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(DB)});$('#msg').textContent='Saved ✓';}\n$('#loginForm').onsubmit=async e=>{e.preventDefault();try{await api('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:$('#lid').value,password:$('#lpw').value})});start();}catch(err){$('#lerr').textContent=err.message;}};\n$('#logout').onclick=async()=>{await api('/api/logout');location.reload();};\n$('#publish').onclick=async()=>{try{const r=await api('/api/publish',{method:'POST'});$('#msg').textContent=r.ok?'Published ✓ '+r.path:r.error;}catch(e){$('#msg').textContent=e.message;}};\nconst VIEWS=[['overview','📊 Overview'],['products','🧴 Products'],['orders','🧾 Orders'],['banners','🎌 Banners & Offer'],['customers','👥 Customers'],['settings','⚙️ Settings'],['ai','🤖 AI Advisor']];\nasync function start(){DB=await api('/api/data');$('#login').hidden=true;$('#app').hidden=false;\n $('#nav').innerHTML=VIEWS.map(([k,t])=>`<button data-v=\"${k}\" class=\"${k===view?'on':''}\">${t}</button>`).join('');\n document.querySelectorAll('#nav button').forEach(b=>b.onclick=()=>{view=b.dataset.v;start();});render();}\nfunction chart(id,series,key,color,label){const c=document.getElementById(id);if(!c)return;const x=c.getContext('2d');\n const W=c.width=c.offsetWidth*2,H=c.height=320;x.scale(1,1);const max=Math.max(1,...series.map(s=>s[key]));\n x.strokeStyle=color;x.lineWidth=4;x.beginPath();\n series.forEach((s,i)=>{const px=40+i*(W-80)/Math.max(1,series.length-1),py=H-50-(s[key]/max)*(H-100);i?x.lineTo(px,py):x.moveTo(px,py);});\n x.stroke();x.fillStyle='#17352b';x.font='28px sans-serif';x.fillText(label+' (max '+max+')',40,40);}\nasync function render(){\n if(view==='overview'){const o=await api('/api/overview');\n  main.innerHTML=`<h1>Overview</h1><div class=\"cards\">\n  ${[['মোট Product',o.totalProducts],['মোট Order',o.totalOrders],['মোট Sales ৳',o.totalSales],['মোট Visitor',o.totalVisitors],['Low Stock',o.lowStock]].map(([t,v])=>`<div class=\"card\">${t}<br><b>${v}</b></div>`).join('')}</div>\n  <h3>Sales / Profit / Visitors (last 30 days)</h3><canvas id=\"c1\"></canvas><canvas id=\"c2\"></canvas><canvas id=\"c3\"></canvas>\n  <p>Profit হিসাবের জন্য Products-এ কেনা দাম (cost) বসান। Visitor tracking-এর জন্য website-এ POST /api/track বসাতে হবে (README)।</p>`;\n  chart('c1',o.series,'sales','#0b7a5c','Sales ৳');chart('c2',o.series,'profit','#e67e22','Profit ৳');chart('c3',o.series,'visitors','#2471a3','Visitors');}\n if(view==='products'){main.innerHTML=`<h1>Products (${DB.products.length})</h1><button id=\"add\">+ নতুন Product</button>\n  <table><tr><th>নাম</th><th>Brand</th><th>Category</th><th>ছবি (path/URL)</th><th>কেনা ৳</th><th>Regular ৳</th><th>Discount %</th><th>Sale ৳</th><th>Stock</th><th>Active</th><th></th></tr>\n  ${DB.products.map((p,i)=>`<tr>${['name','brand','category','image','costPrice','regularPrice','discountPercent'].map(f=>`<td><input data-i=\"${i}\" data-f=\"${f}\" value=\"${esc(p[f])}\"></td>`).join('')}\n  <td><b>${sale(p)}</b></td><td><input data-i=\"${i}\" data-f=\"stock\" value=\"${p.stock}\"></td>\n  <td><input type=\"checkbox\" data-i=\"${i}\" data-f=\"active\" ${p.active?'checked':''}></td>\n  <td><button class=\"danger\" data-del=\"${i}\">✕</button></td></tr>`).join('')}</table><button id=\"sv\">Save</button>`;\n  main.querySelectorAll('input').forEach(inp=>inp.onchange=()=>{const p=DB.products[inp.dataset.i],f=inp.dataset.f;\n   p[f]=inp.type==='checkbox'?inp.checked:(['costPrice','regularPrice','discountPercent','stock'].includes(f)?+inp.value||0:inp.value);render();});\n  $('#add').onclick=()=>{DB.products.push({id:'p'+Date.now(),name:'New Product',brand:'',category:'Serum',image:'',costPrice:0,regularPrice:0,discountPercent:0,stock:0,active:true});render();};\n  main.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{DB.products.splice(b.dataset.del,1);render();});\n  $('#sv').onclick=save;}\n if(view==='orders'){main.innerHTML=`<h1>Orders (${DB.orders.length})</h1><button id=\"add\">+ নতুন Order</button>\n  <table><tr><th>Date</th><th>Customer</th><th>Phone</th><th>Items (productId:qty, comma)</th><th>Total ৳</th><th>Status</th><th></th></tr>\n  ${DB.orders.map((o,i)=>`<tr><td><input data-i=\"${i}\" data-f=\"date\" value=\"${esc(o.date)}\"></td><td><input data-i=\"${i}\" data-f=\"customer\" value=\"${esc(o.customer)}\"></td>\n  <td><input data-i=\"${i}\" data-f=\"phone\" value=\"${esc(o.phone)}\"></td>\n  <td><input data-i=\"${i}\" data-f=\"itemsText\" value=\"${esc((o.items||[]).map(it=>it.productId+':'+it.qty).join(','))}\"></td>\n  <td><input data-i=\"${i}\" data-f=\"total\" value=\"${o.total}\"></td>\n  <td><select data-i=\"${i}\" data-f=\"status\">${['pending','confirmed','delivered','cancelled'].map(s=>`<option ${o.status===s?'selected':''}>${s}</option>`).join('')}</select></td>\n  <td><button class=\"danger\" data-del=\"${i}\">✕</button></td></tr>`).join('')}</table><button id=\"sv\">Save</button>\n  <p>Product ID: ${DB.products.map(p=>p.id+'='+esc(p.name)).join(' · ')}</p>`;\n  main.querySelectorAll('input,select').forEach(inp=>inp.onchange=()=>{const o=DB.orders[inp.dataset.i],f=inp.dataset.f;\n   if(f==='itemsText'){o.items=inp.value.split(',').filter(Boolean).map(s=>{const[id,q]=s.split(':');const p=DB.products.find(x=>x.id===id.trim());return{productId:id.trim(),qty:+q||1,price:p?sale(p):0};});\n     o.total=o.items.reduce((a,it)=>a+it.price*it.qty,0);}\n   else o[f]=f==='total'?+inp.value||0:inp.value;render();});\n  $('#add').onclick=()=>{DB.orders.unshift({id:'o'+Date.now(),date:new Date().toISOString().slice(0,10),customer:'',phone:'',items:[],total:0,status:'pending'});render();};\n  main.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{DB.orders.splice(b.dataset.del,1);render();});\n  $('#sv').onclick=save;}\n if(view==='banners'){const o=DB.offer;main.innerHTML=`<h1>Banners & Offer</h1><div class=\"grid\">\n  ${DB.banners.map((b,i)=>`<div class=\"card\"><label>Title<input data-b=\"${i}\" data-f=\"title\" value=\"${esc(b.title)}\"></label>\n  <label>ছবি path/URL<input data-b=\"${i}\" data-f=\"image\" value=\"${esc(b.image)}\"></label>\n  <label>Link<input data-b=\"${i}\" data-f=\"link\" value=\"${esc(b.link)}\"></label>\n  <label>Active<input type=\"checkbox\" data-b=\"${i}\" data-f=\"active\" ${b.active?'checked':''}></label></div>`).join('')}</div>\n  <h3>Offer</h3><div class=\"card grid\">${[['title','Offer নাম'],['discountPercent','Discount %'],['startDate','শুরু'],['endDate','শেষ'],['promoCode','Promo code']].map(([f,t])=>`<label>${t}<input data-o=\"${f}\" value=\"${esc(o[f])}\"></label>`).join('')}\n  <label>Active<input type=\"checkbox\" data-o=\"active\" ${o.active?'checked':''}></label></div><button id=\"sv\">Save</button>`;\n  main.querySelectorAll('[data-b]').forEach(inp=>inp.onchange=()=>{DB.banners[inp.dataset.b][inp.dataset.f]=inp.type==='checkbox'?inp.checked:inp.value;});\n  main.querySelectorAll('[data-o]').forEach(inp=>inp.onchange=()=>{DB.offer[inp.dataset.o]=inp.type==='checkbox'?inp.checked:(inp.dataset.o==='discountPercent'?+inp.value||0:inp.value);});\n  $('#sv').onclick=save;}\n if(view==='customers'){main.innerHTML=`<h1>Customers (${DB.customers.length})</h1><button id=\"add\">+ Customer</button>\n  <table><tr><th>নাম</th><th>Phone</th><th>Address</th><th>Note</th><th></th></tr>\n  ${DB.customers.map((c,i)=>`<tr>${['name','phone','address','note'].map(f=>`<td><input data-i=\"${i}\" data-f=\"${f}\" value=\"${esc(c[f])}\"></td>`).join('')}<td><button class=\"danger\" data-del=\"${i}\">✕</button></td></tr>`).join('')}</table><button id=\"sv\">Save</button>`;\n  main.querySelectorAll('input').forEach(inp=>inp.onchange=()=>DB.customers[inp.dataset.i][inp.dataset.f]=inp.value);\n  $('#add').onclick=()=>{DB.customers.push({name:'',phone:'',address:'',note:''});render();};\n  main.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{DB.customers.splice(b.dataset.del,1);render();});\n  $('#sv').onclick=save;}\n if(view==='settings'){const s=DB.settings;main.innerHTML=`<h1>Website Settings</h1><div class=\"card grid\">\n  ${[['facebookUrl','Facebook Page URL'],['messengerUrl','Messenger URL'],['whatsappUrl','WhatsApp URL'],['deliveryInsideDhaka','Delivery ঢাকার ভিতরে ৳'],['deliveryOutsideDhaka','Delivery ঢাকার বাইরে ৳'],['paymentMethods','Payment methods']].map(([f,t])=>`<label>${t}<input data-s=\"${f}\" value=\"${esc(s[f])}\"></label>`).join('')}\n  <label>About<textarea data-s=\"about\" rows=\"4\">${esc(s.about)}</textarea></label></div><button id=\"sv\">Save</button>`;\n  main.querySelectorAll('[data-s]').forEach(inp=>inp.onchange=()=>DB.settings[inp.dataset.s]=inp.dataset.s.startsWith('delivery')?+inp.value||0:inp.value);\n  $('#sv').onclick=save;}\n if(view==='ai'){const a=DB.ai;main.innerHTML=`<h1>AI Skin Advisor (পরে)</h1><div class=\"card grid\">\n  <label>Enabled<input type=\"checkbox\" id=\"aiOn\" ${a.enabled?'checked':''}></label>\n  <label>Provider<select id=\"aiProv\"><option ${a.provider==='gemini'?'selected':''}>gemini</option><option ${a.provider==='openai'?'selected':''}>openai</option></select></label>\n  <label>Model<input id=\"aiModel\" value=\"${esc(a.model)}\"></label></div>\n  <p>⚠️ API key এখানে বসাবেন না — server environment variable-এ রাখতে হবে (GEMINI_API_KEY / OPENAI_API_KEY)। Voice + ছবি upload + product suggest এই backend থেকেই চলবে।</p><button id=\"sv\">Save</button>`;\n  $('#sv').onclick=()=>{DB.ai={enabled:$('#aiOn').checked,provider:$('#aiProv').value,model:$('#aiModel').value,note:a.note};save();};}\n}\napi('/api/data').then(()=>start()).catch(()=>{});\n</script></body></html>\n";
const SEED = {"ai": {"enabled": false, "model": "", "note": "API key server environment-এ রাখুন, এখানে নয়।", "provider": "gemini"}, "banners": [{"active": true, "id": "b1", "image": "assets/images/new-year-banner-wide.jpg", "link": "", "title": "New Year Mode On"}, {"active": true, "id": "b2", "image": "assets/images/clean/dr-althea-345-relief-cream-50ml.jpg", "link": "", "title": "Dr. Althea 345"}, {"active": true, "id": "b3", "image": "assets/images/clean/skin1004-hyalu-cica-sun-serum-50ml.jpg", "link": "", "title": "SKIN1004 Hyalu-Cica"}, {"active": true, "id": "b4", "image": "assets/images/clean/medicube-txa-capsule-cream-55g.jpg", "link": "", "title": "Medicube TXA"}, {"active": true, "id": "b5", "image": "assets/images/clean/cosrx-low-ph-good-morning-cleanser-150ml.jpg", "link": "", "title": "COSRX Low pH"}], "customers": [], "offer": {"active": true, "discountPercent": 10, "endDate": "2027-01-03", "promoCode": "NEWYEAR10", "startDate": "2027-01-01", "title": "New Year Offer"}, "orders": [], "products": [{"active": true, "brand": "Dr. Althea", "category": "Moisturizer", "costPrice": 0, "discountPercent": 10, "id": "p1", "image": "assets/images/clean/dr-althea-345-relief-cream-50ml.jpg", "name": "Dr. Althea 345 Relief Cream 50ml", "regularPrice": 2111, "stock": 0}, {"active": true, "brand": "The Face Shop", "category": "Cleanser", "costPrice": 0, "discountPercent": 10, "id": "p2", "image": "assets/images/clean/rice-water-bright-foaming-cleanser-100ml.jpg", "name": "The Face Shop Rice Water Bright Foaming Cleanser 100ml", "regularPrice": 780, "stock": 0}, {"active": true, "brand": "The Face Shop", "category": "Moisturizer", "costPrice": 0, "discountPercent": 10, "id": "p3", "image": "assets/images/clean/rice-ceramide-moisturizing-cream-50ml.jpg", "name": "The Face Shop Rice & Ceramide Moisturizing Cream 50ml", "regularPrice": 1200, "stock": 0}, {"active": true, "brand": "SKIN1004", "category": "Serum", "costPrice": 0, "discountPercent": 10, "id": "p4", "image": "assets/images/clean/skin1004-tone-brightening-ampoule-30ml.jpg", "name": "SKIN1004 Madagascar Centella Tone Brightening Capsule Ampoule 30ml", "regularPrice": 929, "stock": 0}, {"active": true, "brand": "SKIN1004", "category": "Serum", "costPrice": 0, "discountPercent": 10, "id": "p5", "image": "assets/images/clean/skin1004-poremizing-fresh-ampoule-30ml.jpg", "name": "SKIN1004 Madagascar Centella Poremizing Fresh Ampoule 30ml", "regularPrice": 929, "stock": 0}, {"active": true, "brand": "3W Clinic", "category": "Sunscreen", "costPrice": 0, "discountPercent": 10, "id": "p6", "image": "assets/images/clean/3w-clinic-intensive-uv-sunblock-70ml.jpg", "name": "3W Clinic Intensive UV Sunblock Cream SPF50+ PA+++ 70ml", "regularPrice": 544, "stock": 0}, {"active": true, "brand": "SKIN1004", "category": "Sunscreen", "costPrice": 0, "discountPercent": 10, "id": "p7", "image": "assets/images/clean/skin1004-hyalu-cica-sun-serum-50ml.jpg", "name": "SKIN1004 Madagascar Centella Hyalu-Cica Water-Fit Sun Serum SPF50+ PA++++ 50ml", "regularPrice": 1556, "stock": 0}, {"active": true, "brand": "BEAUTÉ melasma-x", "category": "Moisturizer", "costPrice": 0, "discountPercent": 10, "id": "p8", "image": "assets/images/clean/glutathione-brightening-tone-up-cream-40ml.jpg", "name": "BEAUTÉ melasma-x Glutathione Brightening Tone Up Cream 40ml", "regularPrice": 850, "stock": 0}, {"active": true, "brand": "Medicube", "category": "Moisturizer", "costPrice": 0, "discountPercent": 10, "id": "p9", "image": "assets/images/clean/medicube-txa-capsule-cream-55g.jpg", "name": "Medicube TXA Niacinamide Capsule Cream 5% 55g", "regularPrice": 2350, "stock": 0}, {"active": true, "brand": "COSRX", "category": "Cleanser", "costPrice": 0, "discountPercent": 10, "id": "p10", "image": "assets/images/clean/cosrx-low-ph-good-morning-cleanser-150ml.jpg", "name": "COSRX Low pH Good Morning Gel Cleanser 150ml", "regularPrice": 1056, "stock": 0}, {"active": true, "brand": "COSRX", "category": "Cleanser", "costPrice": 0, "discountPercent": 10, "id": "p11", "image": "assets/images/clean/cosrx-salicylic-acid-cleanser-150ml.jpg", "name": "COSRX Salicylic Acid Daily Gentle Cleanser 150ml", "regularPrice": 1056, "stock": 0}, {"active": true, "brand": "AXIS-Y", "category": "Serum", "costPrice": 0, "discountPercent": 10, "id": "p12", "image": "assets/images/clean/axis-y-dark-spot-correcting-glow-serum-50ml.jpg", "name": "AXIS-Y Dark Spot Correcting Glow Serum 50ml", "regularPrice": 1299, "stock": 0}, {"active": true, "brand": "Celimax", "category": "Serum", "costPrice": 0, "discountPercent": 10, "id": "p13", "image": "assets/images/clean/celimax-retinal-shot-tightening-booster-15ml.jpg", "name": "Celimax Retinal Shot Tightening Booster 15ml", "regularPrice": 1450, "stock": 0}, {"active": true, "brand": "Arencia", "category": "Serum", "costPrice": 0, "discountPercent": 10, "id": "p14", "image": "assets/images/clean/arencia-vitamin-c-booster-shot-30ml.jpg", "name": "Arencia Vitamin C Booster Shot 30ml", "regularPrice": 1450, "stock": 0}, {"active": true, "brand": "Anua", "category": "Serum", "costPrice": 0, "discountPercent": 10, "id": "p15", "image": "assets/images/clean/anua-niacinamide-10-txa-4-serum-30ml.jpg", "name": "Anua Niacinamide 10 TXA 4 Dark Spot Serum 30ml", "regularPrice": 2400, "stock": 0}, {"active": true, "brand": "Anua", "category": "Serum", "costPrice": 0, "discountPercent": 10, "id": "p16", "image": "assets/images/clean/anua-pdrn-hyaluronic-capsule-100-serum-30ml.jpg", "name": "Anua PDRN Hyaluronic Acid Capsule 100 Serum 30ml", "regularPrice": 2665, "stock": 0}, {"active": true, "brand": "BEAUTÉ melasma-x", "category": "Moisturizer", "costPrice": 0, "discountPercent": 10, "id": "p17", "image": "assets/images/clean/beaute-melasma-x-underarm-cure-cream-100ml.jpg", "name": "BEAUTÉ melasma-x 3D Underarm Whitening Cure Cream 100ml", "regularPrice": 950, "stock": 0}, {"active": true, "brand": "Christian Dean", "category": "Sunscreen", "costPrice": 0, "discountPercent": 10, "id": "p18", "image": "assets/images/clean/christian-dean-secret-tone-up-sun-cream-70ml.jpg", "name": "Christian Dean Secret Tone-up Sun Cream SPF50+ PA+++ 70ml", "regularPrice": 475, "stock": 0}], "settings": {"about": "100% original Korean skincare, directly imported from Korea. Dhanmondi, Dhaka — delivery all over Bangladesh.", "deliveryInsideDhaka": 80, "deliveryOutsideDhaka": 150, "facebookUrl": "https://facebook.com/koreancosmeticsoutlet.bd", "messengerUrl": "https://m.me/koreancosmeticsoutlet.bd", "paymentMethods": "bKash (delivery charge advance), Dutch-Bangla Bank (details via inbox)", "whatsappUrl": "https://wa.me/8801580504967"}, "visits": []};
let MEM = null;
const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const unhex = s => new Uint8Array(s.match(/../g).map(x=>parseInt(x,16)));
const salePrice = p => Math.round(p.regularPrice*(1-(p.discountPercent||0)/100));
const json = (obj,code=200,extra={}) => new Response(JSON.stringify(obj),{status:code,headers:{'Content-Type':'application/json',...extra}});
async function loadDB(env){
  try{
    if(env.DB){ await env.DB.prepare("CREATE TABLE IF NOT EXISTS kco_state(k TEXT PRIMARY KEY,v TEXT)").run();
      const r = await env.DB.prepare("SELECT v FROM kco_state WHERE k='db'").first();
      if(r) return JSON.parse(r.v); const db=structuredClone(SEED); await saveDB(env,db); return db; }
    if(env.DB_KV){ const v = await env.DB_KV.get('db'); if(v) return JSON.parse(v);
      const db=structuredClone(SEED); await saveDB(env,db); return db; }
  }catch(e){ /* fall through to memory */ }
  if(!MEM) MEM = structuredClone(SEED);
  return MEM;
}
async function saveDB(env,db){
  MEM = db;
  try{
    if(env.DB){ await env.DB.prepare("CREATE TABLE IF NOT EXISTS kco_state(k TEXT PRIMARY KEY,v TEXT)").run();
      await env.DB.prepare("INSERT INTO kco_state(k,v) VALUES('db',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(JSON.stringify(db)).run(); }
    else if(env.DB_KV){ await env.DB_KV.put('db',JSON.stringify(db)); }
  }catch(e){ /* memory copy already kept */ }
}
async function getAuth(env){
  if(env.ADMIN_ID&&env.ADMIN_PASSWORD_HASH&&env.SESSION_SECRET)
    return {id:env.ADMIN_ID,passwordHash:env.ADMIN_PASSWORD_HASH,sessionSecret:env.SESSION_SECRET,source:'env'};
  if(env.DB_KV){
    try{ const v=await env.DB_KV.get('admin_auth');
      if(v){ const a=JSON.parse(v);
        if(a&&a.id&&a.passwordHash&&a.sessionSecret) return {id:a.id,passwordHash:a.passwordHash,sessionSecret:a.sessionSecret,source:'kv'}; }
    }catch(e){ /* treated as not configured; setup re-checks KV and fails closed on KV errors */ }
  }
  return null;
}
async function hashPassword(pw){
  const salt=crypto.getRandomValues(new Uint8Array(16)), iterations=100000;
  const key=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations},key,256);
  return `pbkdf2$${iterations}$${hex(salt)}$${hex(bits)}`;
}
async function verifyPassword(hash,pw){
  const m=(hash||'').match(/^pbkdf2\$(\d+)\$([0-9a-fA-F]+)\$([0-9a-fA-F]+)$/);
  if(!m) return false;
  const key=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:unhex(m[2]),iterations:+m[1]},key,256);
  const calc=hex(bits), want=m[3].toLowerCase();
  if(calc.length!==want.length) return false;
  let diff=0; for(let i=0;i<calc.length;i++) diff|=calc.charCodeAt(i)^want.charCodeAt(i);
  return diff===0;
}
async function sign(secret,v){
  const key=await crypto.subtle.importKey('raw',enc.encode(secret||''),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  return hex(await crypto.subtle.sign('HMAC',key,enc.encode(v)));
}
const b64url=s=>btoa(String.fromCharCode(...enc.encode(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64url=s=>{ try{ return new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))); }catch(e){ return s; } };
async function makeSession(auth){ const v=b64url(auth.id)+'.'+(Date.now()+43200000); return v+'.'+await sign(auth.sessionSecret,v); }
const sessionCookie=async auth=>`kco_admin=${await makeSession(auth)}; HttpOnly; Secure; Path=/; SameSite=Lax; Max-Age=43200`;
async function authed(env,req){
  const auth=await getAuth(env); if(!auth) return false;
  const c=(req.headers.get('cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('kco_admin='));
  if(!c) return false;
  const parts=c.slice(10).split('.'); if(parts.length!==3) return false;
  const v=parts[0]+'.'+parts[1];
  // Accept current base64url-id cookies and legacy raw-id cookies.
  const idOk=unb64url(parts[0])===auth.id||parts[0]===auth.id;
  return idOk && +parts[1]>Date.now() && parts[2]===await sign(auth.sessionSecret,v);
}
const SETUP_HTML=`<!doctype html><html lang="bn"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>প্রথমবার সেটআপ — Korean Cosmetics Outlet Dashboard</title>
<style>*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;background:linear-gradient(135deg,#0b4f42,#12876f);min-height:100vh;display:grid;place-items:center;color:#17352b}
form{background:#fff;padding:32px;border-radius:16px;width:min(380px,92vw);display:grid;gap:12px}
label{display:grid;gap:4px;font-size:14px}input{padding:10px;border:1px solid #cbd5d1;border-radius:8px;width:100%}
button{background:#0b7a5c;color:#fff;border:0;padding:11px 14px;border-radius:9px;cursor:pointer;font-size:16px}
.err{color:#c0392b;min-height:1em}.note{font-size:13px;color:#52665e}</style></head><body>
<form id="f"><h1>কোরিয়ান কসমেটিকস আউটলেট</h1><p><b>প্রথমবার সেটআপ (First-time setup)</b></p>
<p class="note">আপনার Unique ID ও password তৈরি করুন। এটা শুধু একবারই করা যাবে — সেটআপের পর এই পেজ বন্ধ হয়ে যাবে। ID/password মনে রাখুন।</p>
<label>Unique ID<input id="id" autocomplete="username" required minlength="3" maxlength="100"></label>
<label>Password<input id="pw" type="password" autocomplete="new-password" required minlength="6"></label>
<label>Password আবার লিখুন<input id="pw2" type="password" autocomplete="new-password" required minlength="6"></label>
<button>সেটআপ করুন</button><p id="err" class="err"></p></form>
<script>
document.getElementById('f').onsubmit=async e=>{e.preventDefault();
 const err=document.getElementById('err');err.textContent='';
 const id=document.getElementById('id').value.trim(),password=document.getElementById('pw').value,confirm=document.getElementById('pw2').value;
 if(password!==confirm){err.textContent='দুটি password মিলছে না।';return;}
 try{const r=await fetch('/api/setup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,password,confirm})});
  const d=await r.json();if(!r.ok)throw new Error(d.error||r.status);location.href='/';}
 catch(ex){err.textContent=ex.message;}};
</script></body></html>`;
function overview(db){ const byDay={};
  for(const o of db.orders){ if(o.status==='cancelled')continue; const d=(o.date||'').slice(0,10);
    byDay[d]=byDay[d]||{sales:0,profit:0,orders:0}; byDay[d].sales+=o.total||0; byDay[d].orders++;
    for(const it of o.items||[]){const p=db.products.find(x=>x.id===it.productId);
      if(p&&p.costPrice)byDay[d].profit+=(it.price-p.costPrice)*it.qty;} }
  const visits={}; for(const v of db.visits){const d=v.slice(0,10);visits[d]=(visits[d]||0)+1;}
  const days=[...new Set([...Object.keys(byDay),...Object.keys(visits)])].sort().slice(-30);
  return {totalProducts:db.products.length,totalOrders:db.orders.length,
    totalSales:db.orders.filter(o=>o.status!=='cancelled').reduce((a,o)=>a+(o.total||0),0),
    totalVisitors:db.visits.length,lowStock:db.products.filter(p=>p.stock<=3).length,
    series:days.map(d=>({date:d,sales:byDay[d]?.sales||0,profit:byDay[d]?.profit||0,orders:byDay[d]?.orders||0,visitors:visits[d]||0}))}; }
async function publish(env,db){
  const token=env.GITHUB_TOKEN, repo=env.GITHUB_REPO;
  if(!token||!repo) return {ok:false,error:'GITHUB_TOKEN / GITHUB_REPO secret set করা নেই। DEPLOY.md দেখুন।'};
  const branch=env.GITHUB_BRANCH||'main', cfgPath=env.CONFIG_PATH||'site-config.json';
  const config={products:db.products.filter(p=>p.active).map(p=>{const{costPrice,...rest}=p;return{...rest,salePrice:salePrice(p)};}),
    banners:db.banners.filter(b=>b.active),offer:db.offer,settings:db.settings,publishedAt:new Date().toISOString()};
  const api=`https://api.github.com/repos/${repo}/contents/${cfgPath}`;
  const headers={Authorization:`Bearer ${token}`,Accept:'application/vnd.github+json','User-Agent':'kco-dashboard'};
  let sha; const cur=await fetch(`${api}?ref=${branch}`,{headers}); if(cur.ok) sha=(await cur.json()).sha;
  const content=btoa(String.fromCharCode(...enc.encode(JSON.stringify(config,null,2))));
  const res=await fetch(api,{method:'PUT',headers,body:JSON.stringify({message:'Update site-config from dashboard',branch,sha,content})});
  if(!res.ok) return {ok:false,error:'GitHub publish failed: '+res.status};
  return {ok:true,path:cfgPath};
}
export default { async fetch(req,env){
  const url=new URL(req.url);
  if(url.pathname==='/health'){ const auth=await getAuth(env);
    return json({ok:true,storage:env.DB?'d1':env.DB_KV?'kv':'memory',setupRequired:!auth,authSource:auth?auth.source:null}); }
  if(url.pathname==='/api/auth-status'){ const auth=await getAuth(env);
    return json({setupRequired:!auth,kvBound:!!env.DB_KV,authSource:auth?auth.source:null}); }
  if(url.pathname==='/setup'&&req.method==='GET'){
    if(await getAuth(env)) return Response.redirect(new URL('/',url),302);
    return new Response(SETUP_HTML,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}}); }
  if(url.pathname==='/api/setup'&&req.method==='POST'){
    if(await getAuth(env)) return json({error:'Setup already complete. Setup is disabled.'},409);
    if(!env.DB_KV) return json({error:'KV binding DB_KV is not bound. Bind KV namespace as DB_KV first, then reload /setup.'},503);
    // Fail closed if KV cannot be read (do not overwrite an existing admin).
    let existing; try{ existing=await env.DB_KV.get('admin_auth'); }
    catch(e){ return json({error:'KV read failed; setup stopped for safety. Try again.'},503); }
    if(existing) return json({error:'Setup already complete. Setup is disabled.'},409);
    const b=await req.json().catch(()=>({}));
    const id=String(b.id||'').trim(), password=String(b.password||'');
    if(id.length<3||id.length>100||/\s/.test(id)) return json({error:'Unique ID 3–100 characters হতে হবে, space ছাড়া।'},400);
    if(password.length<6) return json({error:'Password কমপক্ষে 6 characters হতে হবে।'},400);
    if(b.confirm!==undefined&&b.confirm!==password) return json({error:'দুটি password মিলছে না।'},400);
    const auth={id,passwordHash:await hashPassword(password),
      sessionSecret:hex(crypto.getRandomValues(new Uint8Array(32))),createdAt:new Date().toISOString()};
    // Re-check immediately before writing to narrow the first-run race.
    try{ if(await env.DB_KV.get('admin_auth')) return json({error:'Setup already complete. Setup is disabled.'},409); }
    catch(e){ return json({error:'KV read failed; setup stopped for safety. Try again.'},503); }
    await env.DB_KV.put('admin_auth',JSON.stringify(auth));
    return json({ok:true,setupComplete:true},200,{'Set-Cookie':await sessionCookie(auth)}); }
  const db=await loadDB(env);
  if(url.pathname==='/api/track'&&req.method==='POST'){ db.visits.push(new Date().toISOString());
    if(db.visits.length>20000)db.visits=db.visits.slice(-20000); await saveDB(env,db);
    return json({ok:true},200,{'Access-Control-Allow-Origin':'*'}); }
  if(url.pathname==='/api/login'&&req.method==='POST'){
    const auth=await getAuth(env);
    if(!auth) return json({error:'প্রথমবার সেটআপ বাকি। /setup পেজে Unique ID ও password তৈরি করুন।',setupRequired:true,setupUrl:'/setup'},503);
    const b=await req.json().catch(()=>({}));
    if(String(b.id||'').trim()===auth.id && await verifyPassword(auth.passwordHash,b.password||''))
      return json({ok:true},200,{'Set-Cookie':await sessionCookie(auth)});
    return json({error:'ID বা password ভুল।'},401); }
  if(url.pathname.startsWith('/api/')){
    if(!await authed(env,req)) return json({error:'Login required'},401);
    if(url.pathname==='/api/logout') return json({ok:true},200,{'Set-Cookie':'kco_admin=; HttpOnly; Secure; Path=/; Max-Age=0'});
    if(url.pathname==='/api/overview') return json(overview(db));
    if(url.pathname==='/api/data') return json(db);
    if(url.pathname==='/api/save'&&req.method==='POST'){ const b=await req.json().catch(()=>({}));
      for(const k of['products','orders','customers','banners','offer','settings','ai']) if(b[k]!==undefined) db[k]=b[k];
      await saveDB(env,db); return json({ok:true}); }
    if(url.pathname==='/api/publish'&&req.method==='POST') return json(await publish(env,db));
    if(url.pathname==='/api/config') return json({products:db.products.map(p=>({...p,salePrice:salePrice(p)})),banners:db.banners,offer:db.offer,settings:db.settings});
    return json({error:'not found'},404); }
  if(url.pathname==='/'&&!(await getAuth(env))) return Response.redirect(new URL('/setup',url),302);
  return new Response(HTML,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
}};
