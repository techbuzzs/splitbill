import type { ReactNode } from "react";
export type Inputs=Record<string,string>;
export type Field={key:string;label:string;kind?:"text"|"area"|"number"|"select"|"check";min?:number;max?:number;step?:number;rows?:number;hint?:string;maxLength?:number;accept?:string;options?:{value:string;label:string}[]};
export type Output={downloads?:{name:string;blob:Blob;label?:string;share?:boolean}[];title?:string;caption?:string;metrics?:{label:string;value:ReactNode}[];table?:{headers:string[];rows:(string|number)[][]};view?:ReactNode;text?:string;filename?:string;blob?:Blob;print?:boolean;copyLabel?:string};
export type Model={autoSave?:boolean;extra?:(props:{inputs:Inputs;update:(value:Inputs)=>void;notify:(label:string)=>void})=>ReactNode;inputTitle?:string;outputTitle?:string;runLabel?:string;initial:Inputs;fields:Field[];persistentKeys?:string[];presets?:Record<string,Inputs>;actions?:{label:string;apply:(v:Inputs)=>Inputs}[];run:(v:Inputs,signal:AbortSignal)=>Output|Promise<Output>};
export const metric=(label:string,value:ReactNode)=>({label,value});
export const choices=(values:string[])=>values.map(value=>({value,label:value}));
export const amount=(value:string,min=0,max=1e12)=>{
 if(!value.trim())throw Error("Enter a value for each numeric field.");
 const n=Number(value);
 if(!Number.isFinite(n)||n<min||n>max)throw Error("Enter a number between "+min+" and "+max+".");
 return n;
};
export const int=(value:string,min=0,max=1e12)=>{
 const n=amount(value,min,max);
 if(!Number.isSafeInteger(n))throw Error("Enter a whole number.");
 return n;
};
export const number=(value:number,digits=3)=>new Intl.NumberFormat("en",{maximumFractionDigits:digits}).format(value);
export const tokenEstimate=(value:string)=>value.match(/[\p{L}\p{N}_]+|[^\p{L}\p{N}_\s]/gu)?.reduce((total,part)=>total+Math.max(1,Math.ceil([...part].length/4)),0)??0;
export const markdown=(rows:(string|number)[][],headers:string[])=>[headers.map(String).join(" | "),headers.map(()=>"---").join(" | "),...rows.map(row=>row.map(value=>String(value).replaceAll("|","\\|").replace(/\r?\n/g," ")).join(" | "))].map(line=>"| "+line+" |").join("\n");
