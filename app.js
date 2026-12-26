'use strict';
const $=s=>document.querySelector(s), main=$('#screen'), dialog=$('dialog');
const native=!!window.Capacitor?.isNativePlatform?.();
const keyDB='field-demo-v1';
const icons={
 home:'M5 2h10l4 4v16H5z M14 2v6h5 M9 12h6 M9 16h4',
 accounts:'M2 9l3-6h14l3 6H2zm2 3v9h16v-9 M9 21v-7h6v7',
 rep:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2z M11 18h2',
 help:'M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20 M12 11v6 M12 7v.5',
 transfer:'M4 14v6h16v-6 M12 2v13 M7 10l5 5 5-5',
 arrow:'M3 12h18 M14 5l7 7-7 7',next:'M9 5l7 7-7 7',back:'M15 5l-7 7 7 7',
 ready:'M3 12l6 6L21 5',sent:'M3 12l6 6L21 5',hold:'M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20 M9 9v6 M15 9v6',
 change:'M2 17l7-7 4 4 8-9 M14 5h7v7',plus:'M4 12h16 M12 4v16',minus:'M4 12h16',
 search:'M10 17a7 7 0 1 0 0-14 7 7 0 1 0 0 14 M15 15l6 6',close:'M5 5l14 14 M19 5L5 19',
 share:'M4 11v10h16V11 M12 16V2 M6 8l6-6 6 6',copy:'M8 8h13v13H8z M16 5V3H3v13h2'
};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
const titles={ready:'Ready to confirm',sent:'Sent in demo',hold:'Account on hold',change:'Price changed'};
const badge=q=>`<span class="status ${stateOf(q)}">${icon(stateOf(q))}${titles[stateOf(q)]}</span>`;
let toastTimer;
function note(text){
  $('#notice').textContent=text;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('#notice').textContent='',4500);
}
function popup(title,body){
  $('#content').innerHTML=`<div class="between"><h1 id="modalTitle">${title}</h1><button class="icon" data-go="close" aria-label="Close">${icon('close')}</button></div>${body}<p class="message" role="status"></p>`;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  (dialog.querySelector('[autofocus]')||dialog.querySelector('button')).focus();
}
function report(text){
  if(dialog.open) $('.message').textContent=text;
  else note(text);
}
function loadList(){
  try{
    const data=JSON.parse(localStorage.getItem(keyDB));
    if(data && Array.isArray(data)&&data.length&&data.every(valid))return data;
  }catch{}
  return samples();
}
let quotes=loadList(),selected=quotes[0].id,sent=false,view=native?'rep':'home',query='',chosen='B',cart=[24,0,0],source=null,pending=null;
function save(list){
  try{localStorage.setItem(keyDB,JSON.stringify(list))}
  catch{report('Cannot save on this device. Check your browser storage.');return false}
  quotes=list;
  return true;
}
if(!save(quotes)) $('#banner').textContent='Storage unavailable. Sample changes cannot be saved.';
const current=()=>quotes.find(q=>q.id===selected);
const when=q=>new Date(q.at).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
const date=q=>new Date(q.at).toLocaleDateString('en-US',{month:'short',day:'numeric'});
const displayTime=q=>new Date(q.at).toDateString()===new Date().toDateString()?when(q):date(q);
const row=(name,value)=>`<div class="line"><span>${name}</span><strong>${value}</strong></div>`;
function moneyBox(q){
  const diff=total(q,true)-total(q);
  return `<div class="money ${total(q,true)>=10000000?'long':''}"><span>${q.sent?'Demo total':diff?'Updated total':'Order total'}</span><strong>${money(total(q,true))}</strong><span class="delta">${diff?'Up '+money(diff):count(q)+' units'}</span></div>`;
}
function productRows(q,review=false){
  return q.qty.map((n,i)=>n?row(`${products[i].name} × ${n}`,money(n*unit(q.key,i,review))):'').join('');
}
function storeLine(k){
  const s=store(k);
  return `<span class="storeline">${icon('accounts')}<span><strong>${storeName(k)}</strong><small>${s.branch} branch, ${s.town}</small></span></span>`;
}
function detail(q){
  if(!q)return '<p class="empty">Select a quote to see its details.</p>';
  const state=stateOf(q),s=store(q.key);
  const message={
    change:'The price changed while the rep was offline. Check the new total, then verify the recipient.',
    hold:'The sample account is on hold. Sending is blocked. Choose an active account for a new quote.',
    ready:'Check the order and confirm the sample recipient before marking it sent.',
    sent:'Sent in this simulation only. No message or order went to a real store.'
  }[state];
  const action={change:'Review price change',ready:'Review quote',hold:'View order',sent:'View summary'}[state];
  return `<button class="return" data-go="home">${icon('back')} Quotes</button>
    <div class="between storetitle"><h2>${storeName(q.key)}</h2><span>${q.id}</span></div>
    <p class="place">${s.branch} branch, ${s.town}, Pangasinan</p>
    ${moneyBox(q)}
    ${row('Offline estimate',money(total(q)))}${row('Quantity',count(q)+' units')}
    <p class="reason">${message}</p>
    <button class="primary wide" data-go="review">${action}${icon('arrow')}</button>
    ${q.id.startsWith('T-')&&!q.sent?'<button data-go="share" class="wide ghost">Share with dashboard</button>':''}`;
}
function renderList(){
  const matches=quotes.filter(q=>q.sent===sent&&[q.id,storeName(q.key),store(q.key).town,titles[stateOf(q)]].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  if(!matches.some(q=>q.id===selected))selected=matches[0]?.id;
  $('#rows').innerHTML=matches.map(q=>`<button data-go="select" data-id="${q.id}" class="record ${selected===q.id?'chosen':''}" aria-pressed="${selected===q.id}">
    <strong>${storeName(q.key)}</strong><span class="ref">${q.id}</span><span class="time">${displayTime(q)}</span>${badge(q)}${icon('next')}</button>`).join('')||'<p class="empty">No matching quotes.</p>';
  $('#detail').innerHTML=detail(current());
}
function dashboard(){
  main.innerHTML=`<div class="shell ${view==='detail'?'showdetail':''}"><section class="queue">
    <div class="between topline"><h1>${sent?'Sent quotes':'Open quotes'}</h1>
    <button class="outline" data-go="new">${icon('plus')} New quote</button></div>
    <div class="filter"><div class="tabs">${[false,true].map(st=>`<button data-go="tab" data-id="${+st}" aria-pressed="${sent===st}">${st?'Sent':'Open'} (${quotes.filter(q=>q.sent===st).length})</button>`).join('')}</div>
    <label class="search">${icon('search')}<input id="find" aria-label="Find a store or quote" type="search" placeholder="Store or quote"></label></div>
    <div class="colnames"><span>Store</span><span>Quote</span><span>Saved</span><span>Status</span></div>
    <div id="rows"></div>
    <button class="transfer" data-go="import">${icon('transfer')} Import from phone</button>
    </section><aside id="detail" aria-label="Selected quote"></aside></div>`;
  $('#find').value=query;
  $('#find').oninput=e=>{query=e.target.value;renderList()};
  renderList();
}
function accountList(){
  main.innerHTML=`<div class="panel"><h1>Accounts</h1><p>Choose a store to see its open quotes.</p>
  ${accounts.map(s=>`<button class="account" data-go="filter" data-id="${s.key}">${storeLine(s.key)}<span class="${s.hold?'hold':''}">${s.hold?'On hold':quotes.filter(q=>q.key===s.key&&!q.sent).length+' open'}</span>${icon('next')}</button>`).join('')}</div>`;
}
function field(){
  main.innerHTML=`<section class="field"><div class="scene"><h1>Field rep</h1><span>Offline quoting</span></div><div class="body">
    <h2>Pumili ng tindahan</h2>
    <label class="search">${icon('search')}<input type="search" id="locate" aria-label="Hanapin ang tindahan" placeholder="Hanapin ang tindahan"></label>
    <div id="shops"></div>
    
    <button class="wide ghost" data-go="home">View saved quotes</button>
  </div></section>`;
  const showStores=()=>{
    const filtered=accounts.filter(s=>(storeName(s.key)+' '+s.town).toLowerCase().includes($('#locate').value.trim().toLowerCase()));
    $('#shops').innerHTML=filtered.map(s=>`<button class="shop" data-go="pick" data-id="${s.key}" >${storeLine(s.key)}${s.hold?'<span class="hold">On hold</span>':icon('next')}</button>`).join('')||'<p>No matching stores.</p>';

  };
  $('#locate').oninput=showStores;
  showStores();
}
function editor(){
  main.innerHTML=`<section class="field"><div class="body">
    <button class="back" data-go="back">${icon('back')} Bagong quote</button>
    <div class="location">${storeLine(chosen)}</div>
    ${store(chosen).hold?'<p class="hold">Naka-hold ang account. Tantiya lang ang puwedeng i-save.</p>':''}
    ${products.map((p,i)=>`<div class="pack"><div><strong>${p.name}</strong><small>${p.size} at ${money(p.price)} each</small></div>
    <div class="stepper"><button data-go="minus" data-id="${i}" aria-label="Remove one ${p.name}">${icon('minus')}</button>
    <input class="qty" type="text" inputmode="numeric" maxlength="3" aria-label="${p.name} quantity" data-i="${i}" value="${cart[i]}">
    <button data-go="plus" data-id="${i}" aria-label="Add one ${p.name}">${icon('plus')}</button></div></div>`).join('')}
    <div class="estimate"><span>Tinatayang halaga</span><strong id="subtotal" aria-live="polite"></strong><small id="units"></small></div>
    <p>Para sa rep lang ang tantiya. Suriin muna ang presyo sa dashboard.</p>
    <button id="save" class="primary wide" data-go="save">I-save ang draft ${icon('arrow')}</button>
    </div></section>`;
  document.querySelectorAll('.qty').forEach(el=>{
    el.onfocus=()=>el.select();
    el.oninput=()=>{
      const cleaned=el.value.replace(/[^0-9]/g,'').slice(0,3);
      el.value=cleaned;
      cart[+el.dataset.i]=Number(cleaned);
      sum();
    };
    el.onblur=()=>el.value=cart[+el.dataset.i];
  });
  sum();
}
function sum(){
  const order={key:chosen,qty:cart};
  $('#subtotal').textContent=money(total(order));
  $('#units').textContent=count(order)+' units';
  $('#save').disabled=!validQty(cart);
  for(let i=0;i<3;i++){
    $(`[data-go="minus"][data-id="${i}"]`).disabled=!cart[i];
    $(`[data-go="plus"][data-id="${i}"]`).disabled=cart[i]>=999;
  }
}
function saved(){
  const q=current();
  main.innerHTML=`<section class="field"><div class="body"><h1>Draft saved</h1><p>${q.id} is saved on this device. The store has not received a quote.</p>
   <div class="location">${storeLine(q.key)}</div>
   ${productRows(q)}
   <div class="estimate"><span>Offline estimate</span><strong>${money(total(q))}</strong></div>
   <p>Share a link to review this draft on another device, or open it here.</p>
   <button class="primary wide" data-go="share">Share with dashboard ${icon('share')}</button>
   <button class="wide outline" data-go="local">Review on this device</button>
   <button class="wide ghost" data-go="rep">Start another quote</button></div></section>`;
}

function review(){
  const q=current();
  if(!q)return;
  const state=stateOf(q);
  const change=state==='change';
  popup(change?'Review price change':'Quote '+q.id,`
    <p>${storeName(q.key)}, ${store(q.key).town}</p>
    ${change?'<p>Sample Pack A changed from ₱50.00 to ₱52.50 per unit.</p>':''}
    ${productRows(q,true)}${row('Reviewed total',money(total(q,true)))}
    ${state==='hold'?'<p class="hold">Account on hold. Sending is blocked.</p>':
      state==='sent'?'<p>This quote was marked sent in the demo. No message was delivered.</p>':
      `<p>Nothing will be sent outside this demo.</p><label class="check"><input id="confirmed" type="checkbox">I checked the total and the recipient, ${storeName(q.key)}.</label>
      <button class="primary wide" data-go="confirm" disabled>Mark as sent in demo</button>`}
    <button class="ghost wide" data-go="close">Back to quotes</button>`);
  if($('#confirmed'))$('#confirmed').onchange=e=>$('[data-go="confirm"]').disabled=!e.target.checked;
}
function share(){
  source=encodeQuote(current());
  popup('Share with dashboard',`<p>Open this link on another device or paste the code into <b>Import from phone</b>. It carries only the sample store, quantities and quote ID.</p>
  <label>Quote code<input id="code" class="code" readonly value="${source}"></label>
  <label>Dashboard link<input id="link" class="code" readonly value="${sampleURL}#quote=${source}"></label>
  ${(native||navigator.share)?`<button class="primary wide" data-go="sendlink">Share link ${icon('share')}</button>`:''}
  <button class="outline wide" data-go="copylink">Copy link ${icon('copy')}</button><button class="ghost wide" data-go="copycode">Copy code</button>`);
  $('#code').onclick=$('#link').onclick=e=>e.target.select();
}
function previewImport(raw){
  const q=parseQuote(raw);
  if(!q){
    if($('#incoming'))report('Check the link or code and try again.');
    else popup('Invalid quote link','<p>Ask the rep to share the sample quote again.</p>');
    return;
  }
  try{addQuote(quotes,q)}catch(e){report(e.message);return}
  const match=quotes.find(z=>z.id===q.id);
  pending=q;
  popup(match?'Already on this device':'Import sample quote',`<p>${q.id} from ${storeName(q.key)}, ${store(q.key).town}</p>
    ${productRows(q)}${row('Offline estimate',money(total(q)))}
    <p>${match?'Opening this quote will not create a duplicate.':'You can check the current sample price after import.'}</p>
    <button class="wide primary" data-go="accept">${match?'Open existing quote':'Import quote'}</button>
    <button class="wide ghost" data-go="close">Cancel</button>`);
}
function help(){
  popup('Try the sales demo',`<p>This independent concept uses fictional stores and prices. It has no connection to Tryco’s sales systems.</p>
   <ol><li>Open <b>Field rep</b> and select Sample Store B.</li><li>Save 24 units of Sample Pack A. The offline estimate is ₱1,200.</li><li>Open the saved draft here or share the link with a second device. Review the new ₱1,260 total.</li></ol>
   <p>Data stays on this device. Imports are manual. No real orders or messages are sent.</p>
   <button class="wide primary" data-go="rep">Try a store visit ${icon('arrow')}</button>
   <button class="wide outline" data-go="import">Import from phone</button>
   ${native?'':'<a class="wide outline" href="https://github.com/Matt-xyl/field-quote-demo/releases/download/v1.0.0/Tryco-Demo.apk">Download Android demo</a>'}
   <button class="wide ghost" data-go="reset">Reset sample data</button>`);
}
function go(next){
  if(dialog.open)dialog.close();
  view=next;
  document.querySelectorAll('nav button').forEach(b=>{
    const active=['rep','edit','saved'].includes(view)?'rep':view==='accounts'?'accounts':'home';
    if(active===b.dataset.go)b.setAttribute('aria-current','page');
    else b.removeAttribute('aria-current');
  });
  if(view==='rep')field();
  else if(view==='edit')editor();
  else if(view==='saved')saved();
  else if(view==='accounts')accountList();
  else dashboard();
  scrollTo(0,0);
  main.focus({preventScroll:true});
}
function focusQuote(q){
  selected=q.id;sent=q.sent;query='';go('detail');
}
function takeHash(){
  if(!location.hash.startsWith('#quote='))return;
  const raw=location.hash.slice(7);
  history.replaceState(null,'',location.pathname+location.search);
  previewImport(raw);
}
function back(){
  if(dialog.open){dialog.close();return true}
  if(view==='edit'){go('rep');return true}
  if(view==='saved'){go('rep');return true}
  if(view==='accounts'||view==='detail'){go('home');return true}
  return false;
}
window.demoBack=back;
document.addEventListener('click',async event=>{
  const b=event.target.closest('button[data-go]');
  if(!b||b.disabled)return;
  const act=b.dataset.go,id=b.dataset.id;
  try{
    switch(act){
      case 'home':
        if(!b.classList.contains('return')){query='';sent=false}
        go('home');break;
      case 'accounts':go('accounts');break;
      case 'new':case 'rep':chosen='B';cart=[24,0,0];go('rep');break;
      case 'filter':query=storeName(id);sent=false;go('home');break;
      case 'pick':chosen=id;go('edit');break;
      case 'edit':go('edit');break;
      case 'back':back();break;
      case 'plus':case 'minus':
        cart[+id]=Math.max(0,Math.min(999,cart[+id]+(act==='plus'?1:-1)));
        $(`[data-i="${id}"]`).value=cart[+id];sum();break;
      case 'save':{
        const q=newQuote(chosen,cart,quotes);
        if(save(addQuote(quotes,q))){selected=q.id;sent=false;query='';go('saved')}
        break;
      }
      case 'tab':sent=id==='1';query='';dashboard();break;
      case 'select':
        selected=id;
        if(matchMedia('(max-width: 900px)').matches)go('detail');
        else {renderList();$(`[data-go="select"][data-id="${id}"]`)?.focus({preventScroll:true})}
        break;
      case 'review':review();break;
      case 'confirm':{
        if(!$('#confirmed')?.checked||!['ready','change'].includes(stateOf(current())))return;
        if(save(quotes.map(q=>q.id===selected?{...q,sent:true}:q))){
          sent=true;query='';go('home');note('Marked sent in the demo. No message was delivered.');
        }
        break;
      }
      case 'help':help();break;
      case 'close':dialog.close();break;
      case 'reset':
        popup('Reset this device?',`<p>This removes saved demo drafts and restores the eight original sample quotes.</p>
          <button autofocus data-go="close" class="wide outline">Keep my drafts</button><button data-go="clear" class="wide primary">Reset sample data</button>`);break;
      case 'clear':
        if(save(samples())){selected=quotes[0].id;query='';sent=false;go(native?'rep':'home');note('Demo reset.')}break;
      case 'local':focusQuote(current());break;
      case 'share':share();break;
      case 'sendlink':
        if(native)await window.Capacitor.Plugins.DemoTransfer.share({code:source});
        else await navigator.share({title:'Sample quote',url:$('#link').value});
        break;
      case 'copylink':case 'copycode':{
        const el=$(act==='copylink'?'#link':'#code');
        try{
          if(native)await window.Capacitor.Plugins.DemoTransfer.copy({text:el.value});
          else await navigator.clipboard.writeText(el.value);
          report(act==='copylink'?'Link copied.':'Code copied.');
        }catch{el.select();report('Use Copy on the selected text.')}
        break;
      }
      case 'import':
        popup('Import from phone',`<p>Paste a link or code from a saved sample draft.</p><form id="transfer"><label>Link or code<input autofocus class="code" id="incoming" maxlength="180" autocomplete="off" required></label><button class="primary wide" type="submit">Check quote</button></form>`);
        $('#transfer').onsubmit=e=>{e.preventDefault();previewImport($('#incoming').value)};break;
      case 'accept':{
        if(!pending)return;
        const updated=addQuote(quotes,pending);
        if(save(updated)){focusQuote(quotes.find(q=>q.id===pending.id));pending=null}
        break;
      }
    }
  }catch(e){if(e.name!=='AbortError')report(act==='sendlink'?'Could not share. Copy the link instead.':e.message)}
});
window.addEventListener('hashchange',takeHash);
window.addEventListener('storage',event=>{
  if(event.key!==keyDB)return;
  quotes=loadList();
  if(!['rep','edit'].includes(view)){go('home');note('Quotes updated in another tab.')}
});
document.querySelectorAll('header [data-go]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.go)));
go(view);
takeHash();
