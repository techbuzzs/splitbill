import { useEffect, useState } from "react";
import { Result, shareText, useBackup } from "./Workspace";
import { APP_CONFIG } from "./lib/appConfig";
import { trackEvent } from "./lib/track";
import { model } from "./model";
import type { Inputs, Output } from "./types";

type Saved={name:string;inputs:Inputs};
type Backup={inputs:Inputs;saved:Saved[]};
const initial=():Backup=>({inputs:model.initial,saved:[]});
function validInputs(value:unknown):value is Inputs{
 if(!value||typeof value!=="object")return false;
 const v=value as Inputs;
 return model.fields.every(f=>typeof v[f.key]==="string"&&v[f.key].length<=(f.maxLength??100000)&&
  (f.kind!=="select"||f.options?.some(o=>o.value===v[f.key]))&&(f.kind!=="check"||["true","false"].includes(v[f.key])));
}
function valid(value:unknown):value is Backup{
 if(!value||typeof value!=="object")return false;
 const v=value as Backup;
 return validInputs(v.inputs)&&Array.isArray(v.saved)&&v.saved.length<=8&&v.saved.every(p=>p&&typeof p.name==="string"&&p.name.length<=60&&validInputs(p.inputs));
}
export default function Tool(){
 const {value,save,controls,setNotice}=useBackup(valid,initial);
 const [inputs,setInputs]=useState(value.inputs),[name,setName]=useState("");
 const [result,setResult]=useState<Output>(),[error,setError]=useState(""),[pending,setPending]=useState(false),[revision,refresh]=useState(0);
 useEffect(()=>setInputs(value.inputs),[value]);
 useEffect(()=>{
  const abort=new AbortController();
  const timer=setTimeout(()=>{
   setPending(true);setError("");
   void Promise.resolve().then(()=>model.run(inputs,abort.signal)).then(output=>{
    if(!abort.signal.aborted){setResult(output);setPending(false);}
   }).catch(reason=>{
    if(!abort.signal.aborted){setError(reason instanceof Error?reason.message:"Couldn’t calculate this input.");setResult(undefined);setPending(false);}
   });
  },170);
  return ()=>{clearTimeout(timer);abort.abort();};
 },[inputs,revision]);
 const update=(next:Inputs)=>{setInputs(next);if(model.autoSave) save({inputs:next,saved:value.saved});};
 const change=(key:string,value:string)=>update({...inputs,[key]:value});
 async function copy(){
  try{if(result?.text){await shareText(result.text);setNotice("Copied.");trackEvent("activate");trackEvent("share");}}
  catch{setNotice("Clipboard unavailable. Select the text to copy it.");}
 }
 async function exportFile(file:{name:string;blob:Blob;share?:boolean}){
  const item = new File([file.blob],file.name,{type:file.blob.type});
  try{if(file.share&&navigator.canShare?.({files:[item]})){await navigator.share({files:[item]});trackEvent("share");trackEvent("activate");return;}}catch(error){if(error instanceof DOMException&&error.name==="AbortError")return;}
  const url=URL.createObjectURL(item),link=document.createElement("a");link.href=url;link.download=file.name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);trackEvent("share");trackEvent("activate");setNotice("Downloaded.");
 }
 function download(){
  if(!result||!result.filename)return;
  const blob=result.blob??new Blob([result.text??""],{type:"text/plain;charset=utf-8"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=result.filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  trackEvent("share");setNotice("Downloaded.");
 }
 return <><div className="tool-columns bench">
 <section className="ui-card tool-panel bench-inputs"><h2>{model.inputTitle??"Inputs"}</h2>
 {model.presets&&<div className="tool-actions">{Object.entries(model.presets).map(([name,preset])=><button className="button-outline" type="button" key={name} onClick={()=>update({...inputs,...preset})}>{name}</button>)}</div>}
 {model.extra&&<model.extra inputs={inputs} update={update} notify={setNotice}/>}
 <div className="bench-fields">{model.fields.map(f=><label key={f.key} className={"tool-field "+(f.kind==="check"?"bench-check":"")}>
 {f.kind==="check"?<><input type="checkbox" checked={inputs[f.key]==="true"} onChange={e=>change(f.key,String(e.target.checked))}/>{f.label}</>:<>{f.label}{f.kind==="area"?
 <textarea rows={f.rows??5} spellCheck={false} maxLength={f.maxLength??100000} value={inputs[f.key]} onChange={e=>change(f.key,e.target.value)}/>:
 f.kind==="select"?<select value={inputs[f.key]} onChange={e=>change(f.key,e.target.value)}>{f.options?.map(item=><option key={item.value} value={item.value}>{item.label}</option>)}</select>:
 <input type={f.kind==="number"?"number":"text"} min={f.min} max={f.max} step={f.step??"any"} maxLength={f.maxLength} value={inputs[f.key]} onChange={e=>change(f.key,e.target.value)}/>}</>}
 {f.hint&&<small>{f.hint}</small>}
 {f.accept&&<input type="file" aria-label={"Upload "+f.label} accept={f.accept} onChange={async e=>{const file=e.target.files?.[0];e.target.value="";if(!file)return;if(file.size>2_000_000){setNotice("Choose a file under 2 MB.");return;}try{change(f.key,(await file.text()).slice(0,f.maxLength??100000));}catch{setNotice("Couldn’t read the file.");}}}/>}
 </label>)}</div>
 <div className="tool-actions"><button className="ui-btn-primary" type="button" onClick={()=>{refresh(i=>i+1);trackEvent("activate");}}>Run {model.runLabel??"calculation"}</button>
 {model.actions?.map(action=><button className="button-outline" type="button" key={action.label} onClick={()=>{try{update(action.apply(inputs));trackEvent("activate");}catch(reason){setNotice(reason instanceof Error?reason.message:"Couldn’t update the input.");}}}>{action.label}</button>)}</div>
 </section>
 <section className="ui-card tool-panel bench-output" aria-busy={pending}><h2>{result?.title??model.outputTitle??"Results"}</h2>
 {error&&<p role="alert">{error}</p>}
 {result&&<>
 {result.caption&&<p className="tool-help">{result.caption}</p>}
 {result.metrics&&<div className="tool-result-grid">{result.metrics.map(m=><Result key={m.label} label={m.label}>{m.value}</Result>)}</div>}
 {result.view}
 {result.table&&<div className="bench-table" tabIndex={0} role="region" aria-label="Result table"><table><thead><tr>{result.table.headers.map(h=><th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{result.table.rows.map((row,i)=><tr key={i}>{row.map((cell,j)=><td key={j}>{cell}</td>)}</tr>)}</tbody></table></div>}
 {result.text&&<pre className="tool-code" aria-label="Generated output">{result.text}</pre>}
 <div className="tool-actions">{result.text&&<button className="button-outline" type="button" onClick={()=>void copy()}>{result.copyLabel??"Copy output"}</button>}
 {result.downloads?.map(item=><button className="button-outline" type="button" key={item.label??item.name} onClick={()=>void exportFile(item)}>{item.label??"Download "+item.name}</button>)}
 {result.filename&&<button className="button-outline" type="button" onClick={download}>Download {result.filename}</button>}
 {result.print&&<button className="button-outline" type="button" onClick={()=>window.print()}>Print or save PDF</button>}</div>
 </>}
 </section></div>
 <section className="ui-card tool-panel bench-library"><form onSubmit={e=>{e.preventDefault();if(!name.trim())return;
  const persisted=model.persistentKeys?{...model.initial,...Object.fromEntries(model.persistentKeys.map(key=>[key,inputs[key]]))}:inputs;
  const saved=[{name:name.trim(),inputs:persisted},...value.saved.filter(p=>p.name!==name.trim())].slice(0,8);
  save({inputs:persisted,saved});setName("");setNotice("Workspace saved on this device.");
 }}>
 <label className="tool-field">Workspace name<input value={name} maxLength={60} onChange={e=>setName(e.target.value)}/></label><button className="button-outline" disabled={!name.trim()}>Save workspace</button></form>
 <div className="tool-actions">{value.saved.map(p=><button className="button-outline" key={p.name} type="button" onClick={()=>update(p.inputs)}>{p.name}</button>)}</div>
 <p className="tool-help">{APP_CONFIG.APP_SHORT_NAME} processes inputs in the browser. Saved workspaces are stored on this device.</p></section>
 {controls}</>;
}
