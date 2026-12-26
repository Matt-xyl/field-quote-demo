'use strict';
// All values are fictional. Amounts use integer centavos.
const accounts = [
  {key:'B', branch:'Main', town:'Dagupan'},
  {key:'C', branch:'East', town:'Urdaneta',hold:true},
  {key:'A', branch:'West', town:'Lingayen'},
  {key:'D', branch:'North', town:'San Carlos'},
  {key:'E', branch:'South', town:'Alaminos'}
];
const products = [
  {name:'Sample Pack A', size:'100 mL', price:5000},
  {name:'Sample Pack B', size:'250 mL', price:8500},
  {name:'Sample Pack C', size:'500 mL', price:13500}
];
const sampleURL = 'https://matt-xyl.github.io/field-quote-demo/';
const store = key => accounts.find(a => a.key === key);
const storeName = key => 'Sample Store '+key;
const money = amount => '₱'+(amount/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const unit = (key,i,review) => key==='B' && i===0 && review ? 5250 : products[i].price;
const total = (q,review=false) => q.qty.reduce((sum,n,i)=>sum+n*unit(q.key,i,review),0);
const count = q => q.qty.reduce((a,b)=>a+b,0);
const stateOf = q => q.sent?'sent':store(q.key).hold?'hold':total(q)!==total(q,true)?'change':'ready';
const validQty = a => Array.isArray(a)&&a.length===3&&a.every(n=>Number.isInteger(n)&&n>=0&&n<=999)&&a.some(n=>n>0);
const valid = q => q && typeof q.id==='string' && /^(Q-\d{3}|T-[A-F0-9]{8})$/.test(q.id) && !!store(q.key) &&
  validQty(q.qty)&&Number.isSafeInteger(q.at)&&q.at>=0&&q.at<8640000000000000&&typeof q.sent==='boolean'&&!(store(q.key).hold&&q.sent);
function samples(){
  return [[17,'B',[24,0,0],10,5],[16,'C',[6,2,0],9,56],[18,'A',[12,0,4],10,14],[15,'D',[0,8,0],9,38],
    [14,'E',[3,2,1],9,10],[13,'A',[0,4,2],9,2],[12,'E',[12,0,0],8,45],[11,'D',[1,1,1],8,21]]
    .map(([id,key,qty,h,m],i)=>({id:'Q-0'+id,key,qty,at:new Date().setHours(h,m,0,0),sent:i>=5}));
}
function newQuote(key,qty,existing){
  if(!store(key)||!validQty(qty)) throw Error('Check the store and quantity.');
  let id;
  do{id='T-'+crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8,'0').toUpperCase()}while(existing.some(q=>q.id===id));
  return {id,key,qty:[...qty],at:Date.now(),sent:false};
}
// Share only an ID, a preset account letter and three counts. No free text or prices.
const encodeQuote = q=>'F1-'+q.id.slice(2)+'-'+q.key+'-'+q.qty.join('-');
function parseQuote(s){
  let code=s.trim();
  if(code.startsWith(sampleURL+'#quote=')) code=code.slice(sampleURL.length+7);
  const m=/^F1-([A-F0-9]{8})-([ABCDE])-(\d{1,3})-(\d{1,3})-(\d{1,3})$/.exec(code.toUpperCase());
  if(!m) return null;
  const q={id:'T-'+m[1],key:m[2],qty:m.slice(3).map(Number),at:Date.now(),sent:false};
  return valid(q)?q:null;
}
function addQuote(list,q){
  if(!valid(q))throw Error('Invalid sample quote.');
  const found=list.find(z=>z.id===q.id);
  if(!found)return [q,...list];
  if(q.key!==found.key||q.qty.some((n,i)=>n!==found.qty[i]))throw Error('This ID is already in use for another order.');
  return list;
}
