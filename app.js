const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const store={get(k,d){try{return JSON.parse(localStorage.getItem("fr_"+k))??d}catch(e){return d}},set(k,v){localStorage.setItem("fr_"+k,JSON.stringify(v))}};
function esc(s){return String(s??"").replace(/[&<>\"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function toast(m){const t=$("#toast");t.textContent=m;t.classList.add("show");clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove("show"),4400)}
async function hash(pw,salt){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(salt+":"+pw));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}
const user=()=>store.get("session",null);
const taka=n=>"৳"+Number(Math.round(n)).toLocaleString("en-IN");
const short=n=>n>=10000000?"৳"+(n/10000000).toFixed(2).replace(/\.?0+$/,"")+" crore":n>=100000?"৳"+(n/100000).toFixed(1).replace(/\.0$/,"")+" lakh":taka(n);
function notify(text){let n=store.get("notifs",[]);n.unshift({text,at:Date.now(),read:false});store.set("notifs",n.slice(0,40));updateBell()}
function modal(html){$("#modalBody").innerHTML=html;$("#modal").classList.remove("hidden")}
function closeModal(){$("#modal").classList.add("hidden")}
/* campaign state: pledges add to raised/backers; user campaigns merge in */
function myCampaigns(){return store.get("mycampaigns",[])}
function allCampaigns(){const pledges=store.get("pledges",[]);
  return CAMPAIGNS.concat(myCampaigns()).map(c=>{const mine=pledges.filter(p=>p.cid===c.id&&p.status==="active");
    const extra=mine.reduce((s,p)=>s+p.amount,0);
    return {...c,raised:c.raised+extra,backers:c.backers+mine.length,mine:mine.reduce((s,p)=>s+p.amount,0),
      pct:Math.min(100,Math.round((c.raised+extra)/c.goal*100)),funded:c.raised+extra>=c.goal}})}
const findC=id=>allCampaigns().find(c=>c.id===id);
function saved(){return store.get("saved",[])}
function toggleSave(id,btn){let s=saved();if(s.includes(id)){s=s.filter(x=>x!==id);toast("Removed from your saved campaigns")}else{s.push(id);toast("Saved ❤ Find it anytime in your dashboard")}store.set("saved",s);
  if(btn){btn.classList.toggle("on",s.includes(id));btn.textContent=s.includes(id)?"♥":"♡"}updateSaveDot()}
function card(c){const sv=saved().includes(c.id);
  const badge=c.funded?'<span class="badge done">Funded ✓</span>':c.days<=7?'<span class="badge hot">Ending soon</span>':c.pct>=75?'<span class="badge hot">Almost there</span>':"";
  return `<article class="card"><button class="save ${sv?"on":""}" data-save="${c.id}" aria-label="Save campaign">${sv?"♥":"♡"}</button>
  <a href="campaign.html?id=${c.id}"><img src="images/${c.img}.jpg" alt="${esc(c.title)}" loading="lazy"></a>
  <div class="card-body"><div><span class="badge">${esc(c.cat)}</span> ${badge}</div>
  <h3><a href="campaign.html?id=${c.id}">${esc(c.title)}</a></h3>
  <div class="tagline">${esc(c.tagline)}</div>
  <div class="bar"><i style="width:${c.pct}%"></i></div>
  <div class="fundline"><span><b>${short(c.raised)}</b> raised</span><span>${c.pct}%</span></div>
  <div class="meta">of ${short(c.goal)} goal · ${c.backers.toLocaleString()} backers · 📍 ${esc(c.loc)}</div>
  ${c.mine?`<div class="badge done">You backed ${taka(c.mine)}</div>`:""}
  <div class="card-foot"><span class="meta">⏳ ${c.days} days left</span><a class="btn coral small" href="campaign.html?id=${c.id}">Back this</a></div>
  </div></article>`}
function bindSave(scope=document){scope.querySelectorAll("[data-save]").forEach(b=>b.onclick=e=>{e.preventDefault();toggleSave(b.dataset.save,b)})}
function updateSaveDot(){const d=$("#saveDot");if(d){const n=saved().length;d.textContent=n;d.style.display=n?"":"none"}}
function updateBell(){const d=$("#bellDot");if(d){const n=store.get("notifs",[]).filter(x=>!x.read).length;d.textContent=n;d.style.display=n?"":"none"}}
/* header/footer */
(function(){if(store.get("theme","light")==="dark")document.body.classList.add("dark");
  const tb=$("#themeBtn");if(tb)tb.onclick=()=>{document.body.classList.toggle("dark");store.set("theme",document.body.classList.contains("dark")?"dark":"light")};
  const mb=$("#menuBtn");if(mb)mb.onclick=()=>$("#mainNav").classList.toggle("open");
  const mx=$("#modalX");if(mx)mx.onclick=closeModal;
  const md=$("#modal");if(md)md.addEventListener("click",e=>{if(e.target.id==="modal")closeModal()});
  const u=user();const aa=$("#authArea");if(aa)aa.innerHTML=u?`<a class="btn ghost small" href="dashboard.html">👤 ${esc(u.name.split(" ")[0])}</a>`:`<a class="btn ghost small" href="login.html">Sign in</a>`;
  updateSaveDot();updateBell();
  const nf=$("#newsForm");if(nf)nf.onsubmit=e=>{e.preventDefault();const em=nf.querySelector("input").value.trim();let s=store.get("subs",[]);
    if(s.includes(em)){toast("You already get the Friday FundRise letter ✓");return}s.push(em);store.set("subs",s);nf.reset();toast("Subscribed ✓ One thoughtful letter, every Friday")};
})();
/* HOME */
if($("#homeTrending")){const all=allCampaigns();
  $("#homeTrending").innerHTML=[...all].sort((a,b)=>b.backers-a.backers).slice(0,4).map(card).join("");
  $("#homeEnding").innerHTML=[...all].filter(c=>!c.funded).sort((a,b)=>a.days-b.days).slice(0,4).map(card).join("");
  $("#homeCats").innerHTML=CATEGORIES.map(([c,i])=>`<a class="cat" href="explore.html?cat=${encodeURIComponent(c)}"><span>${i}</span>${c}<small>${all.filter(x=>x.cat===c).length*47+38} live campaigns</small></a>`).join("");
  $("#successGrid").innerHTML=SUCCESS.map(([t,c,img,d,q])=>`<article class="card"><img src="images/${img}.jpg" alt="${esc(t)}"><div class="card-body"><div><span class="badge done">Funded ✓</span> <span class="badge">${c}</span></div><h3>${t}</h3><div class="tagline">${d}</div><p style="margin:6px 0 0"><i>“${q}”</i></p></div></article>`).join("");
  $("#testi").innerHTML=TESTIMONIALS.map(([n,c,t])=>`<div class="step"><div style="color:var(--amber);font-size:19px">★★★★★</div><p>“${t}”</p><b>${n}</b><div class="meta">${c}</div></div>`).join("");
  bindSave();
  $("#heroSearch").onsubmit=e=>{e.preventDefault();location.href="explore.html?"+new URLSearchParams({q:$("#hq").value.trim(),cat:$("#hcat").value}).toString()};
}
/* EXPLORE */
if($("#exploreGrid")){const P=new URLSearchParams(location.search);
  $("#fQ").value=P.get("q")||"";$("#fCat").value=P.get("cat")||"";
  function render(){const q=$("#fQ").value.trim().toLowerCase(),cat=$("#fCat").value,min=+$("#fPct").value||0,
    sort=$("#fSort").value,ending=$("#fEnding").checked,nearly=$("#fNearly").checked;
    let r=allCampaigns().filter(c=>(!q||(c.title+" "+c.tagline+" "+c.cat+" "+c.loc+" "+c.creator).toLowerCase().includes(q))
      &&(!cat||c.cat===cat)&&c.pct>=min&&(!ending||c.days<=10)&&(!nearly||(c.pct>=75&&!c.funded)));
    if(sort==="raised")r.sort((a,b)=>b.raised-a.raised);else if(sort==="backers")r.sort((a,b)=>b.backers-a.backers);
    else if(sort==="ending")r.sort((a,b)=>a.days-b.days);else if(sort==="pct")r.sort((a,b)=>b.pct-a.pct);
    else r.sort((a,b)=>b.backers/Math.max(b.days,1)-a.backers/Math.max(a.days,1));
    $("#resCount").textContent=r.length+" campaign"+(r.length===1?"":"s");
    $("#exploreGrid").innerHTML=r.length?r.map(card).join(""):`<div class="empty" style="grid-column:1/-1"><h3>No campaigns match those filters</h3><p>Try a wider search — new campaigns launch every morning.</p><button class="btn coral" id="clearF">Clear all filters</button></div>`;
    bindSave();
    const cf=$("#clearF");if(cf)cf.onclick=()=>{["fQ","fCat","fPct"].forEach(id=>$("#"+id).value="");$("#fEnding").checked=$("#fNearly").checked=false;render()}}
  ["fQ","fCat","fPct","fSort","fEnding","fNearly"].forEach(id=>$("#"+id).addEventListener("input",render));render();
}
/* CATEGORIES page */
if($("#catPage")){const all=allCampaigns();
  $("#catPage").innerHTML=CATEGORIES.map(([c,i])=>{const list=all.filter(x=>x.cat===c);
    const top=[...list].sort((a,b)=>b.backers-a.backers)[0];
    return `<div class="step"><span style="font-size:36px">${i}</span><h3>${c}</h3>
    <p class="meta">${list.length*47+38} live campaigns · ${short(list.reduce((s,x)=>s+x.raised,0)*23)} raised this year</p>
    ${top?`<p><b>Trending:</b> <a href="campaign.html?id=${top.id}" style="color:var(--teal)">${esc(top.title)}</a> — ${top.pct}% funded</p>`:""}
    <a class="btn ghost small" href="explore.html?cat=${encodeURIComponent(c)}">Browse ${c} →</a></div>`}).join("");
}
/* CAMPAIGN DETAIL */
function tiersFor(c){if(c.tiers&&c.tiers.length)return c.tiers;
  return [{amt:250,name:"Supporter",desc:"Your name on the campaign wall of thanks, a handwritten postcard from the team and every project update first.",limit:null,claimed:Math.round(c.backers*.42),eta:"Aug 2027"},
  {amt:1000,name:"Champion",desc:"Everything in Supporter, plus an invitation to the launch-day event (or a live video tour) and a printed impact report.",limit:500,claimed:Math.min(487,Math.round(c.backers*.3)),eta:"Sep 2027"},
  {amt:5000,name:"Founding Backer",desc:"Everything in Champion, plus your name permanently displayed at the project site and a personal call from "+c.creator.split(" ")[0]+" when the goal is reached.",limit:100,claimed:Math.min(91,Math.round(c.backers*.06)),eta:"Oct 2027"},
  {amt:25000,name:"Patron",desc:"Everything in Founding Backer, plus a private site visit for two, dinner with the team and first refusal on naming a room, boat or grove.",limit:20,claimed:Math.min(14,Math.round(c.backers*.008)),eta:"Nov 2027"}]}
function budgetFor(c){if(c.budget)return c.budget;
  const parts=[["Materials & equipment",46],["Local staff & training",24],["Transport & logistics",13],["Community outreach",9],["Contingency & maintenance fund",8]];
  return parts.map(([n,p])=>({name:n,pct:p,amt:Math.round(c.goal*p/100)}))}
if($("#campaignRoot")){const id=new URLSearchParams(location.search).get("id");const c=findC(id);
  if(!c){$("#campaignRoot").innerHTML=`<div class="empty"><h2>Campaign not found</h2><p>It may have finished and moved to our success archive.</p><a class="btn coral" href="explore.html">Explore live campaigns</a></div>`}
  else{document.title=c.title+" · FundRise";
    const updates=store.get("updates_"+c.id,null)||[
      {d:"12 Dec 2026",t:"Halfway there — thank you!",b:"We crossed the halfway mark this week. The team has locked supplier prices so every taka pledged now buys exactly what the budget promised."},
      {d:"28 Nov 2026",t:"Site visit photos & revised timeline",b:"We walked the site with community leaders and adjusted the schedule around the harvest. Nothing about the goal changes; delivery moves two weeks earlier."},
      {d:"9 Nov 2026",t:"We are live on FundRise",b:"After months of preparation, our campaign is open. Every pledge, share and kind word brings this closer. Ask us anything in the comments."}];
    const seedComments=[["Sadia N.","Backed the Champion tier. The budget breakdown is exactly what I wish every campaign published."],["Tanvir R.","Shared this with our alumni group in Dhaka — three pledges already. Keep going!"],["Priya D.","Question: will backers get photos when the work is finished?"],["Creator reply","Yes — every backer receives a photo report and the final accounts, whatever tier you chose."]];
    let comments=store.get("comments_"+c.id,null)||seedComments.map(([n,b],i)=>({name:n,body:b,at:Date.now()-(i+2)*86400e3}));
    const recent=BACKER_NAMES.slice(0,6).map((n,i)=>({name:n,amt:[500,1000,250,2000,500,5000][i],when:["12 min ago","38 min ago","1 hr ago","2 hrs ago","3 hrs ago","5 hrs ago"][i]}));
    const sv=saved().includes(c.id);
    $("#campaignRoot").innerHTML=`
    <p class="meta"><a href="explore.html">← All campaigns</a> · <a href="explore.html?cat=${encodeURIComponent(c.cat)}">${esc(c.cat)}</a></p>
    <h1 style="font-size:clamp(30px,4.4vw,48px)">${esc(c.title)}</h1>
    <p style="font-size:19px;color:var(--muted)">${esc(c.tagline)}</p>
    <div class="detail"><div>
      <img class="heroimg" src="images/${c.img}.jpg" alt="${esc(c.title)}">
      <div class="panel" style="margin-top:22px"><h3>📖 The story</h3><p>${esc(c.story)}</p>
      <p><b>Expected impact:</b> ${esc(c.impact)}</p>
      <div class="kv"><span>Creator</span><b>${esc(c.creator)} ✓ verified</b></div>
      <div class="kv"><span>Location</span><b>📍 ${esc(c.loc)}</b></div>
      <div class="kv"><span>Funding model</span><b>All-or-nothing — pledges refunded if the goal is missed</b></div></div>
      <div class="panel"><h3>💰 Where the money goes</h3>
      ${budgetFor(c).map(b=>`<div class="budget-row"><div style="display:flex;justify-content:space-between"><span>${esc(b.name)}</span><b>${taka(b.amt)} · ${b.pct}%</b></div><div class="bar"><i style="width:${b.pct*2}%"></i></div></div>`).join("")}
      <p class="hint">FundRise fee 5% and payment processing are included in the goal. Final accounts are published to all backers.</p></div>
      <div class="panel"><h3>🗓️ Timeline</h3><div class="timeline">
      <div><b>Jan 2027 — Campaign closes & funds released</b><p class="meta">Backers charged only if the goal is reached. Supplier orders placed within 7 days.</p></div>
      <div><b>Feb–Apr 2027 — Build & deliver</b><p class="meta">Weekly photo updates to backers; community committee verifies each milestone.</p></div>
      <div><b>May 2027 — Launch & rewards</b><p class="meta">Opening event, reward fulfilment and the published final accounts.</p></div></div>
      <h3 style="margin-top:22px">⚠️ Risks & honesty</h3>
      <p class="meta" style="font-size:15px">Monsoon weather and material prices are the main risks. Prices are locked with suppliers where possible, an 8% contingency is budgeted, and if delivery slips we tell backers first — with a revised date, not silence.</p></div>
      <div class="panel"><h3>📣 Updates (${updates.length})</h3>
      ${updates.map(u=>`<div style="border-bottom:1px solid var(--line);padding:13px 0"><b>${esc(u.t)}</b> <span class="meta">· ${esc(u.d)}</span><p style="margin:5px 0">${esc(u.b)}</p></div>`).join("")}</div>
      <div class="panel"><h3>💬 Comments (${comments.length})</h3><div id="commentList">
      ${comments.map(cm=>`<div class="comment"><div class="avatar">${esc(cm.name[0])}</div><div><b>${esc(cm.name)}</b> <span class="meta">${new Date(cm.at).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}</span><p style="margin:3px 0">${esc(cm.body)}</p></div></div>`).join("")}</div>
      <form id="commentForm" style="margin-top:18px"><div class="field"><label for="cmBody">Join the conversation</label>
      <textarea id="cmBody" rows="3" placeholder="Ask the creator a question or cheer them on…" required></textarea></div>
      <button class="btn" type="submit">Post comment</button></form></div>
    </div>
    <aside><div class="panel sticky">
      <div class="bigpct">${c.pct}%</div><p style="margin:2px 0"><b>${taka(c.raised)}</b> pledged of <b>${taka(c.goal)}</b> goal</p>
      <div class="bar" style="height:14px;margin:14px 0"><i style="width:${c.pct}%"></i></div>
      <div class="kv"><span>Backers</span><b>${c.backers.toLocaleString()}</b></div>
      <div class="kv"><span>Time left</span><b>⏳ ${c.days} days</b></div>
      <div class="kv"><span>Average pledge</span><b>${taka(c.raised/Math.max(c.backers,1))}</b></div>
      ${c.mine?`<p class="badge done" style="margin-top:14px">✓ You backed ${taka(c.mine)}</p>`:""}
      <button class="btn coral" id="backBtn" style="width:100%;margin-top:18px;font-size:17px;padding:15px">Back this campaign</button>
      <div style="display:flex;gap:10px;margin-top:12px">
        <button class="btn ghost" id="saveBtn" style="flex:1">${sv?"♥ Saved":"♡ Save"}</button>
        <button class="btn ghost" id="shareBtn" style="flex:1">🔗 Share</button></div>
      <p class="hint" style="text-align:center;margin-top:14px">All-or-nothing: you are charged only if the goal is reached by the deadline. Cancel anytime before it closes.</p>
      <h3 style="margin-top:24px">Recent backers</h3>
      ${recent.map(r=>`<div class="kv"><span><span class="avatar" style="width:30px;height:30px;font-size:13px;display:inline-grid;vertical-align:middle;margin-right:8px">${r.name[0]}</span>${r.name}</span><span><b>${taka(r.amt)}</b> <span class="meta">${r.when}</span></span></div>`).join("")}
    </div></aside></div>
    <h2 style="margin-top:44px">🎁 Choose your reward</h2>
    <div class="grid" id="tierGrid">${tiersFor(c).map((t,i)=>{const left=t.limit?t.limit-t.claimed:null;
      return `<div class="tier"><div class="amt">${taka(t.amt)}</div><h3>${esc(t.name)}</h3><p class="meta" style="font-size:15px">${esc(t.desc)}</p>
      <div class="kv"><span>Backers</span><b>${t.claimed.toLocaleString()}</b></div>
      <div class="kv"><span>Estimated delivery</span><b>${esc(t.eta)}</b></div>
      ${left!==null?`<p class="badge ${left<=20?"hot":""}">${left} of ${t.limit} left</p>`:'<p class="badge">Unlimited</p>'}
      <button class="btn coral" data-tier="${i}" style="width:100%;margin-top:12px" ${left!==null&&left<=0?"disabled":""}>${left!==null&&left<=0?"Sold out":"Select "+taka(t.amt)}</button></div>`}).join("")}
    </div>
    <div class="sec-head" style="margin-top:48px"><div><h2>You may also love</h2></div><a class="btn ghost" href="explore.html">All campaigns →</a></div>
    <div class="grid">${allCampaigns().filter(x=>x.id!==c.id&&(x.cat===c.cat)).concat(allCampaigns().filter(x=>x.id!==c.id&&x.cat!==c.cat)).slice(0,4).map(card).join("")}</div>`;
    bindSave();
    $("#saveBtn").onclick=()=>{toggleSave(c.id);$("#saveBtn").textContent=saved().includes(c.id)?"♥ Saved":"♡ Save"};
    $("#shareBtn").onclick=async()=>{const url=location.href;
      try{await navigator.clipboard.writeText(url);toast("Link copied 🔗 Share it anywhere")}catch(e){toast(url)}};
    $("#commentForm").onsubmit=e=>{e.preventDefault();const body=$("#cmBody").value.trim();if(body.length<2)return;
      const u=user();comments.unshift({name:u?u.name:"Guest backer",body,at:Date.now()});
      store.set("comments_"+c.id,comments);toast("Comment posted ✓ The creator will be notified");setTimeout(()=>location.reload(),700)};
    const openPledge=(presetAmt,tierName)=>{const u=user();
      if(!u){toast("Sign in first so your pledge lands in your dashboard");setTimeout(()=>location.href="login.html?next="+encodeURIComponent(location.pathname.split("/").pop()+location.search),900);return}
      let amt=presetAmt||1000;
      modal(`<h2>Back “${esc(c.title)}”</h2>
      ${tierName?`<p class="badge done">Reward: ${esc(tierName)}</p>`:""}
      <div class="amt-grid">${[250,500,1000,2500].map(a=>`<button type="button" data-amt="${a}" class="${a===amt?"on":""}">${taka(a)}</button>`).join("")}</div>
      <form id="pledgeForm">
      <div class="field"><label for="pAmt">Pledge amount (৳)</label><input id="pAmt" type="number" min="50" step="10" value="${amt}" required>
      <div class="hint">Minimum ৳50. Charged only if the campaign reaches its goal.</div></div>
      <div class="field"><label for="pName">Name on card</label><input id="pName" value="${esc(u.name)}" required></div>
      <div class="field"><label for="pCard">Card number</label><input id="pCard" inputmode="numeric" placeholder="4242 4242 4242 4242" maxlength="19" required>
      <div class="err" id="cardErr">Enter a valid 16-digit card number.</div></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
      <div class="field"><label for="pExp">Expiry (MM/YY)</label><input id="pExp" placeholder="12/28" maxlength="5" required><div class="err" id="expErr">Use a future date, MM/YY.</div></div>
      <div class="field"><label for="pCvc">CVC</label><input id="pCvc" inputmode="numeric" placeholder="123" maxlength="4" required></div></div>
      <div class="field"><label class="checkline"><input type="checkbox" id="pAnon"> Back anonymously (hide my name from the backer list)</label></div>
      <div class="kv"><span>Pledge</span><b id="sumAmt">${taka(amt)}</b></div>
      <div class="kv"><span>Charged today</span><b>৳0 — all-or-nothing</b></div>
      <button class="btn coral" type="submit" style="width:100%;margin-top:16px;padding:15px">Confirm pledge</button>
      <p class="hint" style="text-align:center">Cancel or change your pledge anytime before the campaign closes.</p></form>`);
      const sync=()=>{$("#sumAmt").textContent=taka(+$("#pAmt").value||0);
        $$("#modalBody [data-amt]").forEach(b=>b.classList.toggle("on",+b.dataset.amt===+$("#pAmt").value))};
      $$("#modalBody [data-amt]").forEach(b=>b.onclick=()=>{$("#pAmt").value=b.dataset.amt;sync()});
      $("#pAmt").addEventListener("input",sync);
      $("#pCard").addEventListener("input",e=>{e.target.value=e.target.value.replace(/\D/g,"").slice(0,16).replace(/(.{4})/g,"$1 ").trim()});
      $("#pExp").addEventListener("input",e=>{let v=e.target.value.replace(/\D/g,"").slice(0,4);e.target.value=v.length>2?v.slice(0,2)+"/"+v.slice(2):v});
      $("#pledgeForm").onsubmit=e=>{e.preventDefault();
        const amount=+$("#pAmt").value,cardNum=$("#pCard").value.replace(/\s/g,""),exp=$("#pExp").value;
        const [mm,yy]=exp.split("/").map(Number);const expOk=mm>=1&&mm<=12&&(2000+yy>2026||(2000+yy===2026&&mm>=12));
        $("#cardErr").style.display=cardNum.length===16?"none":"block";
        $("#expErr").style.display=expOk?"none":"block";
        if(amount<50){toast("Minimum pledge is ৳50");return}
        if(cardNum.length!==16||!expOk||$("#pCvc").value.length<3){toast("Please check the payment details");return}
        const pledges=store.get("pledges",[]);
        pledges.unshift({id:"PLG-"+Date.now().toString(36).toUpperCase(),cid:c.id,title:c.title,img:c.img,amount,tier:tierName||"No reward — just supporting",anon:$("#pAnon").checked,status:"active",at:Date.now()});
        store.set("pledges",pledges);
        notify("Pledge confirmed: "+taka(amount)+" to “"+c.title+"”. Charged only if it funds.");
        modal(`<div style="text-align:center"><div style="font-size:58px">🎉</div><h2>You are a backer!</h2>
        <p>Your <b>${taka(amount)}</b> pledge to <b>${esc(c.title)}</b> is confirmed.</p>
        <p class="meta">Pledge reference <b>${pledges[0].id}</b> · Charged only if the goal is reached · Cancel anytime before close</p>
        <a class="btn coral" href="dashboard.html">View my pledges</a>
        <button class="btn ghost" onclick="location.reload()">Back to campaign</button></div>`)};
    };
    $("#backBtn").onclick=()=>openPledge(1000,null);
    $$("[data-tier]").forEach(b=>b.onclick=()=>{const t=tiersFor(c)[+b.dataset.tier];openPledge(t.amt,t.name)});
  }
}
/* START CAMPAIGN */
if($("#startForm")){const u=user();
  if(!u){$("#startGate").innerHTML=`<div class="empty" style="margin-bottom:26px"><h3>Sign in to launch your campaign</h3><p>Your draft, backers and payouts live in your FundRise account.</p><a class="btn coral" href="login.html?next=start.html">Sign in</a> <a class="btn ghost" href="signup.html">Create account</a></div>`}
  const imgs=[6646918,356036,8613089,3861958,1072824,6646987,8422143,1106468,1775043,2733918,6647025,12102681];
  let chosenImg=imgs[0];
  $("#imgPick").innerHTML=imgs.map(i=>`<img src="images/${i}.jpg" data-img="${i}" class="${i===chosenImg?"on":""}" alt="Campaign photo option">`).join("");
  $$("#imgPick img").forEach(im=>im.onclick=()=>{chosenImg=+im.dataset.img;$$("#imgPick img").forEach(x=>x.classList.toggle("on",x===im))});
  const fee=()=>{const g=+$("#sGoal").value||0;const net=g-Math.round(g*.05)-Math.round(g*.029);
    $("#feeBox").innerHTML=`<div class="kv"><span>Goal</span><b>${taka(g)}</b></div>
    <div class="kv"><span>FundRise fee (5%, only if funded)</span><b>− ${taka(g*.05)}</b></div>
    <div class="kv"><span>Payment processing (2.9%)</span><b>− ${taka(g*.029)}</b></div>
    <div class="kv"><span>You receive if funded</span><b style="color:var(--teal)">${taka(net)}</b></div>
    <div class="kv"><span>If the goal is missed</span><b>৳0 fees · all pledges refunded</b></div>`};
  $("#sGoal").addEventListener("input",fee);fee();
  let tierCount=0;
  window.addTier=(amt="",name="",desc="")=>{tierCount++;
    const div=document.createElement("div");div.className="tier";div.innerHTML=`
    <div style="display:grid;grid-template-columns:1fr 2fr;gap:12px">
    <div class="field"><label>Amount (৳)</label><input type="number" min="50" class="tAmt" value="${amt}" placeholder="1000" required></div>
    <div class="field"><label>Reward name</label><input class="tName" value="${esc(name)}" placeholder="Champion" required></div></div>
    <div class="field"><label>What backers receive</label><textarea class="tDesc" rows="2" placeholder="Describe the reward clearly…" required>${esc(desc)}</textarea></div>
    <button type="button" class="btn ghost small" onclick="this.parentElement.remove()">Remove tier</button>`;
    $("#tierBuilder").appendChild(div)};
  addTier(250,"Supporter","Name on the wall of thanks and every update first.");
  addTier(1000,"Champion","Launch-day invitation and a printed impact report.");
  $("#addTierBtn").onclick=()=>addTier();
  const draft=store.get("draft",null);
  if(draft){["sTitle","sCat","sLoc","sGoal","sDays","sTagline","sStory","sImpact"].forEach(id=>{if(draft[id])$("#"+id).value=draft[id]});fee();
    toast("Draft restored ✓ Pick up where you left off")}
  $("#saveDraftBtn").onclick=()=>{const d={};["sTitle","sCat","sLoc","sGoal","sDays","sTagline","sStory","sImpact"].forEach(id=>d[id]=$("#"+id).value);
    store.set("draft",d);toast("Draft saved ✓ It will be here when you return")};
  $("#startForm").onsubmit=e=>{e.preventDefault();
    if(!user()){toast("Sign in first to launch");location.href="login.html?next=start.html";return}
    const title=$("#sTitle").value.trim(),goal=+$("#sGoal").value,story=$("#sStory").value.trim();
    if(title.length<8){toast("Give your campaign a clearer title (8+ characters)");return}
    if(goal<10000){toast("Minimum goal is ৳10,000");return}
    if(story.length<120){toast("Tell the full story — at least 120 characters builds trust");return}
    const tiers=$$("#tierBuilder .tier").map(t=>({amt:+t.querySelector(".tAmt").value,name:t.querySelector(".tName").value.trim(),
      desc:t.querySelector(".tDesc").value.trim(),limit:null,claimed:0,eta:"Sep 2027"})).filter(t=>t.amt>=50&&t.name);
    if(!tiers.length){toast("Add at least one reward tier");return}
    const c={id:"my-"+Date.now().toString(36),title,cat:$("#sCat").value,creator:user().name,loc:$("#sLoc").value.trim()||"Bangladesh",
      goal,raised:0,backers:0,days:+$("#sDays").value||30,img:chosenImg,tagline:$("#sTagline").value.trim(),story,
      impact:$("#sImpact").value.trim()||"Impact details shared in campaign updates",tiers,mineCampaign:true};
    const mine=myCampaigns();mine.unshift(c);store.set("mycampaigns",mine);store.set("draft",null);
    notify("Your campaign “"+title+"” is live on FundRise 🎉");
    modal(`<div style="text-align:center"><div style="font-size:58px">🚀</div><h2>Your campaign is live!</h2>
    <p><b>${esc(title)}</b> is now open for pledges for ${c.days} days, goal ${taka(goal)}.</p>
    <a class="btn coral" href="campaign.html?id=${c.id}">View my campaign</a>
    <a class="btn ghost" href="dashboard.html">Creator dashboard</a></div>`)};
}
/* AUTH */
function fieldErr(id,msg){const e=$("#"+id);if(e){e.textContent=msg;e.style.display=msg?"block":"none"}return !msg}
if($("#signupForm")){$("#signupForm").onsubmit=async e=>{e.preventDefault();
  const name=$("#suName").value.trim(),email=$("#suEmail").value.trim().toLowerCase(),pw=$("#suPw").value,pw2=$("#suPw2").value;
  let ok=fieldErr("suNameErr",name.length>=3?"":"Enter your full name");
  ok=fieldErr("suEmailErr",/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)?"":"Enter a valid email address")&&ok;
  ok=fieldErr("suPwErr",pw.length>=8?"":"Password must be at least 8 characters")&&ok;
  ok=fieldErr("suPw2Err",pw===pw2?"":"Passwords do not match")&&ok;
  if(!ok)return;
  const users=store.get("users",{});
  if(users[email]){fieldErr("suEmailErr","An account with this email already exists — sign in instead");return}
  const salt=Math.random().toString(36).slice(2,10);
  users[email]={name,salt,hash:await hash(pw,salt),joined:Date.now()};store.set("users",users);
  store.set("session",{name,email});notify("Welcome to FundRise, "+name.split(" ")[0]+"! 🎉");
  toast("Account created 🎉 Welcome to FundRise, "+name.split(" ")[0]);
  setTimeout(()=>location.href=new URLSearchParams(location.search).get("next")||"dashboard.html",800)}}
if($("#loginForm")){$("#loginForm").onsubmit=async e=>{e.preventDefault();
  const email=$("#liEmail").value.trim().toLowerCase(),pw=$("#liPw").value;
  const users=store.get("users",{});const rec=users[email];
  if(!rec){fieldErr("liErr","No account found for this email — create one below");return}
  if(await hash(pw,rec.salt)!==rec.hash){fieldErr("liErr","Incorrect password — try again or reset it");return}
  store.set("session",{name:rec.name,email});toast("Welcome back, "+rec.name.split(" ")[0]+" 👋");
  setTimeout(()=>location.href=new URLSearchParams(location.search).get("next")||"dashboard.html",700)}}
if($("#forgotForm")){$("#forgotForm").onsubmit=async e=>{e.preventDefault();
  const email=$("#foEmail").value.trim().toLowerCase();const users=store.get("users",{});
  if(!users[email]){fieldErr("foErr","No account found for this email");return}
  $("#forgotForm").classList.add("hidden");$("#resetForm").classList.remove("hidden");
  toast("Reset code sent to "+email+" — enter it below");
  $("#resetForm").onsubmit=async ev=>{ev.preventDefault();
    const code=$("#foCode").value.trim(),pw=$("#foPw").value;
    if(code.length<4){fieldErr("foCodeErr","Enter the code from your email");return}
    if(pw.length<8){fieldErr("foPwErr","Password must be at least 8 characters");return}
    const salt=Math.random().toString(36).slice(2,10);
    users[email].salt=salt;users[email].hash=await hash(pw,salt);store.set("users",users);
    toast("Password reset ✓ Sign in with your new password");
    setTimeout(()=>location.href="login.html",900)}}}
/* CONTACT */
if($("#contactForm")){$("#contactForm").onsubmit=e=>{e.preventDefault();
  const msgs=store.get("messages",[]);msgs.unshift({name:$("#ctName").value.trim(),email:$("#ctEmail").value.trim(),
    topic:$("#ctTopic").value,body:$("#ctBody").value.trim(),at:Date.now()});store.set("messages",msgs);
  e.target.reset();toast("Message sent ✓ We reply within one working day")}}
/* FAQ */
$$(".faq-q").forEach(q=>q.onclick=()=>{const item=q.parentElement;const open=item.classList.contains("open");
  $$(".faq-item").forEach(i=>i.classList.remove("open"));if(!open)item.classList.add("open")});
/* DASHBOARD */
if($("#dashRoot")){const u=user();
  if(!u){$("#dashRoot").innerHTML=`<div class="empty"><h2>Sign in to see your dashboard</h2><p>Your pledges, saved campaigns and creator tools live here.</p><a class="btn coral" href="login.html?next=dashboard.html">Sign in</a> <a class="btn ghost" href="signup.html">Create account</a></div>`}
  else{let tab=new URLSearchParams(location.search).get("tab")||"pledges";
    function render(){const pledges=store.get("pledges",[]);const active=pledges.filter(p=>p.status==="active");
      const notifs=store.get("notifs",[]);const mine=myCampaigns();
      const total=active.reduce((s,p)=>s+p.amount,0);
      let body="";
      if(tab==="pledges"){body=pledges.length?pledges.map(p=>{const c=findC(p.cid);
        return `<div class="row-item"><img src="images/${p.img}.jpg" alt=""><div class="grow">
        <b><a href="campaign.html?id=${p.cid}">${esc(p.title)}</a></b>
        <div class="meta">${esc(p.tier)} · ${p.id} · ${new Date(p.at).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}${p.anon?" · anonymous":""}</div>
        ${c?`<div class="bar" style="margin-top:8px"><i style="width:${c.pct}%"></i></div><div class="meta">${c.pct}% funded · ${c.days} days left</div>`:""}</div>
        <div style="text-align:right"><b style="font-size:20px">${taka(p.amount)}</b>
        <div>${p.status==="active"?`<span class="badge done">Active</span>`:`<span class="badge hot">Cancelled</span>`}</div>
        ${p.status==="active"?`<button class="btn ghost small" data-cancel="${p.id}" style="margin-top:8px">Cancel pledge</button>`:""}</div></div>`}).join("")
        :`<div class="empty"><h3>No pledges yet</h3><p>Find a campaign that moves you — pledges are charged only if it funds.</p><a class="btn coral" href="explore.html">Explore campaigns</a></div>`}
      else if(tab==="saved"){const list=saved().map(findC).filter(Boolean);
        body=list.length?`<div class="grid">${list.map(card).join("")}</div>`
        :`<div class="empty"><h3>Nothing saved yet</h3><p>Tap the heart on any campaign to keep it here.</p><a class="btn coral" href="explore.html">Explore campaigns</a></div>`}
      else if(tab==="mine"){body=(mine.length?mine.map(mc=>{const c=findC(mc.id);
        return `<div class="row-item"><img src="images/${mc.img}.jpg" alt=""><div class="grow">
        <b><a href="campaign.html?id=${mc.id}">${esc(mc.title)}</a></b>
        <div class="meta">${esc(mc.cat)} · ${esc(mc.loc)} · ${c.days} days left</div>
        <div class="bar" style="margin-top:8px"><i style="width:${c.pct}%"></i></div>
        <div class="meta">${taka(c.raised)} of ${taka(c.goal)} · ${c.pct}% · ${c.backers} backers</div></div>
        <div><button class="btn small" data-update="${mc.id}">Post update</button>
        <a class="btn ghost small" href="campaign.html?id=${mc.id}">View</a></div></div>`}).join("")
        :`<div class="empty"><h3>You have not launched a campaign yet</h3><p>It takes about ten minutes, and listing is free.</p></div>`)
        +`<p style="text-align:center;margin-top:20px"><a class="btn coral" href="start.html">＋ Start a campaign</a></p>`}
      else if(tab==="notifs"){body=notifs.length?notifs.map(n=>`<div class="row-item"><div class="grow">${n.read?"":"<b>• </b>"}${esc(n.text)}<div class="meta">${new Date(n.at).toLocaleString("en-GB")}</div></div></div>`).join("")
        +`<button class="btn ghost" id="markRead">Mark all as read</button>`
        :`<div class="empty"><h3>No notifications</h3><p>Pledge confirmations and campaign updates will appear here.</p></div>`}
      else if(tab==="settings"){const users=store.get("users",{});const rec=users[u.email]||{};
        body=`<div class="panel"><h3>Profile</h3>
        <form id="profileForm"><div class="field"><label>Full name</label><input id="pfName" value="${esc(u.name)}" required></div>
        <div class="field"><label>Email</label><input value="${esc(u.email)}" disabled><div class="hint">Member since ${rec.joined?new Date(rec.joined).toLocaleDateString("en-GB",{month:"long",year:"numeric"}):"2026"}</div></div>
        <button class="btn" type="submit">Save profile</button></form></div>
        <div class="panel"><h3>Change password</h3>
        <form id="pwForm"><div class="field"><label>Current password</label><input id="pwOld" type="password" required></div>
        <div class="field"><label>New password (8+ characters)</label><input id="pwNew" type="password" required></div>
        <button class="btn" type="submit">Change password</button></form></div>
        <div class="panel"><h3>Session</h3><button class="btn ghost" id="logoutBtn">Sign out</button></div>`}
      $("#dashRoot").innerHTML=`<h1 style="font-size:clamp(30px,4vw,44px)">Assalamu alaikum, ${esc(u.name.split(" ")[0])} 👋</h1>
      <p class="meta" style="font-size:16px">Your pledges, saved campaigns and creator tools — all in one place.</p>
      <div class="dash-stats">
        <div class="step"><b>${taka(total)}</b><div class="meta">Total pledged (active)</div></div>
        <div class="step"><b>${active.length}</b><div class="meta">Active pledges</div></div>
        <div class="step"><b>${saved().length}</b><div class="meta">Saved campaigns</div></div>
        <div class="step"><b>${mine.length}</b><div class="meta">Campaigns created</div></div></div>
      <div class="tabs">${[["pledges","🤝 My pledges"],["saved","❤ Saved"],["mine","🚀 My campaigns"],["notifs","🔔 Notifications"],["settings","⚙️ Settings"]]
        .map(([k,l])=>`<button class="tab ${tab===k?"on":""}" data-tab="${k}">${l}</button>`).join("")}</div>
      <div id="dashBody">${body}</div>`;
      $$("[data-tab]").forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render()});
      bindSave();
      $$("[data-cancel]").forEach(b=>b.onclick=()=>{const pledges=store.get("pledges",[]);
        const p=pledges.find(x=>x.id===b.dataset.cancel);
        modal(`<h2>Cancel this pledge?</h2><p>Your <b>${taka(p.amount)}</b> pledge to <b>${esc(p.title)}</b> will be cancelled and you will not be charged. You can pledge again anytime before the campaign closes.</p>
        <button class="btn coral" id="confirmCancel">Yes, cancel pledge</button>
        <button class="btn ghost" onclick="closeModal()">Keep my pledge</button>`);
        $("#confirmCancel").onclick=()=>{p.status="cancelled";store.set("pledges",pledges);
          notify("Pledge cancelled: "+taka(p.amount)+" to “"+p.title+"”. You will not be charged.");
          closeModal();toast("Pledge cancelled — you will not be charged");render()}});
      $$("[data-update]").forEach(b=>b.onclick=()=>{const mc=mine.find(x=>x.id===b.dataset.update);
        modal(`<h2>Post an update</h2><p class="meta">Backers of “${esc(mc.title)}” will see this on the campaign page.</p>
        <form id="updForm"><div class="field"><label>Headline</label><input id="updTitle" required placeholder="Milestone reached!"></div>
        <div class="field"><label>Update</label><textarea id="updBody" rows="4" required placeholder="Tell backers what happened, with specifics…"></textarea></div>
        <button class="btn coral" type="submit">Publish update</button></form>`);
        $("#updForm").onsubmit=e=>{e.preventDefault();
          const key="updates_"+mc.id;const ups=store.get(key,[]);
          ups.unshift({d:new Date().toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}),
            t:$("#updTitle").value.trim(),b:$("#updBody").value.trim()});
          store.set(key,ups);closeModal();toast("Update published 📣 Backers have been notified");
          notify("You posted an update to “"+mc.title+"”.")}});
      const mr=$("#markRead");if(mr)mr.onclick=()=>{const n=store.get("notifs",[]);n.forEach(x=>x.read=true);store.set("notifs",n);updateBell();render()};
      const pf=$("#profileForm");if(pf)pf.onsubmit=e=>{e.preventDefault();const name=$("#pfName").value.trim();
        if(name.length<3){toast("Enter your full name");return}
        const users=store.get("users",{});if(users[u.email])users[u.email].name=name;store.set("users",users);
        store.set("session",{name,email:u.email});toast("Profile saved ✓");setTimeout(()=>location.reload(),700)};
      const pwf=$("#pwForm");if(pwf)pwf.onsubmit=async e=>{e.preventDefault();
        const users=store.get("users",{});const rec=users[u.email];
        if(await hash($("#pwOld").value,rec.salt)!==rec.hash){toast("Current password is incorrect");return}
        if($("#pwNew").value.length<8){toast("New password must be at least 8 characters");return}
        const salt=Math.random().toString(36).slice(2,10);rec.salt=salt;rec.hash=await hash($("#pwNew").value,salt);
        store.set("users",users);e.target.reset();toast("Password changed ✓")};
      const lo=$("#logoutBtn");if(lo)lo.onclick=()=>{store.set("session",null);toast("Signed out — see you soon 👋");
        setTimeout(()=>location.href="index.html",700)};
    }
    render();
  }
}
