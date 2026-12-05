import {int,amount,choices,metric} from "./types";
import {jsonArray} from "./common";
import type {Inputs,Model} from "./types";

type Member={name:string;upi:string};
type Expense={payer:string;amount:number;label:string;shares:Record<string,number>};
const initial={members:JSON.stringify([{name:"Rahul",upi:""},{name:"Ananya",upi:""}]),expenses:"[]",name:"Goa Weekend",member:"",upi:"",payer:"Rahul",total:"1450",label:"Hotel",mode:"Equal Split",shares:""};
const paise=(value:string)=>Math.round(amount(value,.01,100000000)*100);
const money=(n:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(n/100);
function members(v:Inputs){return jsonArray(v.members,20).map(row=>{
 const m=row as Member;
 if(!m||typeof m.name!=="string"||!m.name.trim()||typeof m.upi!=="string"||(m.upi&&!/^[\w.-]+@[\w.-]+$/.test(m.upi)))throw Error("Check member name or UPI ID.");
 return m;
});}
function expenses(v:Inputs){return jsonArray(v.expenses,500).map(row=>{
 const e=row as Expense;
 if(!e||typeof e.payer!=="string"||typeof e.label!=="string"||!Number.isSafeInteger(e.amount)||e.amount<=0||!e.shares||typeof e.shares!=="object"||Object.values(e.shares).some(n=>!Number.isSafeInteger(n)||n<0)||Object.values(e.shares).reduce((a,b)=>a+b,0)!==e.amount)throw Error("Invalid expense record.");
 return e;
});}
function shares(v:Inputs,group:Member[],price:number){
 const parsed=new Map(v.shares.trim().split("\n").filter(Boolean).map(line=>{
  const i=line.lastIndexOf("=");return [line.slice(0,i).trim(),line.slice(i+1).trim()];
 }));
 if(v.mode!=="Equal Split"&&(!parsed.size||[...parsed.keys()].some(name=>!group.some(m=>m.name===name))))throw Error("Enter member=value on separate lines.");
 if(v.mode==="Exact Amounts"){
  const values=group.map(m=>Math.round(amount(parsed.get(m.name)??"0",0,1e8)*100));
  if(values.reduce((a,b)=>a+b,0)!==price)throw Error("Exact shares must add up to the expense.");
  return Object.fromEntries(group.map((m,i)=>[m.name,values[i]]));
 }
 const weights=group.map(m=>v.mode==="Equal Split"?1:int(parsed.get(m.name)??"0",0,100000));
 const total=weights.reduce((a,b)=>a+b,0);if(!total)throw Error("Assign at least one positive weight.");
 const amounts=weights.map((weight,i)=>({i,whole:Math.floor(price*weight/total),fraction:(price*weight)%total}));
 let remainder=price-amounts.reduce((a,b)=>a+b.whole,0);
 for(const a of [...amounts].sort((a,b)=>b.fraction-a.fraction||a.i-b.i))if(remainder-->0)a.whole++;
 return Object.fromEntries(group.map((m,i)=>[m.name,amounts[i].whole]));
}
export const model:Model={initial,autoSave:true,
 fields:[{key:"name",label:"Group or trip name"},{key:"member",label:"New member name"},{key:"upi",label:"Member UPI ID (optional)"},
 {key:"payer",label:"Paid by (member name)"},{key:"total",label:"Amount (INR)",kind:"number"},{key:"label",label:"Expense label"},
 {key:"mode",label:"Split method",kind:"select",options:choices(["Equal Split","Exact Amounts","Shares/Weights"])},{key:"shares",label:"Custom shares (one member=value per line)",kind:"area",rows:3}],
 actions:[
  {label:"New group",apply:v=>({...initial,name:v.name,members:"[]"})},
  {label:"Add member",apply:v=>{const group=members(v),name=v.member.trim();if(!name||group.length>=20||group.some(m=>m.name===name)||v.upi&&!/^[\w.-]+@[\w.-]+$/.test(v.upi))throw Error("Enter a unique member and valid optional UPI ID.");return {...v,members:JSON.stringify([...group,{name,upi:v.upi}]),member:"",upi:""};}},
  {label:"Add expense",apply:v=>{const group=members(v),logged=expenses(v);if(!group.some(m=>m.name===v.payer)||logged.length>=500)throw Error("Choose an existing payer and keep the group under 500 expenses.");const price=paise(v.total);return {...v,expenses:JSON.stringify([...logged,{payer:v.payer,amount:price,label:v.label,shares:shares(v,group,price)}])};}}
 ],
 run(v){
  const group=members(v),ledger=expenses(v),balances=new Map(group.map(m=>[m.name,0]));
  for(const entry of ledger){if(!balances.has(entry.payer))throw Error("An expense payer is missing from the group.");balances.set(entry.payer,balances.get(entry.payer)!+entry.amount);
   for(const [name,price] of Object.entries(entry.shares)){if(!balances.has(name))throw Error("An expense member is missing.");balances.set(name,balances.get(name)!-price);}}
  const debt=[...balances].filter(([,n])=>n<0).map(([name,n])=>({name,n:-n})),credit=[...balances].filter(([,n])=>n>0).map(([name,n])=>({name,n}));
  const transfers:{from:string;to:string;price:number}[]=[];
  while(debt.length&&credit.length){debt.sort((a,b)=>b.n-a.n||a.name.localeCompare(b.name));credit.sort((a,b)=>b.n-a.n||a.name.localeCompare(b.name));
   const a=debt[0],b=credit[0],price=Math.min(a.n,b.n);transfers.push({from:a.name,to:b.name,price});a.n-=price;b.n-=price;if(!a.n)debt.shift();if(!b.n)credit.shift();}
  return {title:v.name,metrics:[metric("Members",group.length),metric("Expenses",money(ledger.reduce((n,e)=>n+e.amount,0))),metric("Suggested transfers",transfers.length)],
   table:{headers:["Member","Net balance"],rows:[...balances].map(([name,n])=>[name,money(n)])},
   view:<ul>{transfers.map(t=>{const upi=group.find(m=>m.name===t.to)?.upi;return <li key={t.from+"→"+t.to}>{t.from} pays {t.to} {money(t.price)}{upi&&<a href={"upi://pay?"+new URLSearchParams({pa:upi,pn:t.to,am:(t.price/100).toFixed(2),cu:"INR"})}> · Open UPI payment</a>}</li>;})}</ul>,
   text:"🧾 "+v.name+"\n"+(transfers.map(t=>"• "+t.from+" pays "+t.to+" "+money(t.price)).join("\n")||"All settled."),copyLabel:"Copy group settlement",
   caption:"The greedy matching produces a deterministic reduced set of transfers. Some groups admit a smaller set. Save each trip as a named workspace before starting another."};
 }
};
