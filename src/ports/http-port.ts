import type {Bytes,ByteView} from './file-port.ts';
export interface HttpRequest {method:string;url:string;headers:{[name:string]:string};body:Bytes}
export type Payload = {kind:'bytes';data:ByteView}|{kind:'base64';data:string}|{kind:'text';data:string};
export interface HttpResponse {status:number;headers:{[name:string]:string};body:Payload}
export type HttpHandler=(request:HttpRequest)=>HttpResponse;

export const LIFECYCLE_CHECK_MS = 250;
export function json(value: unknown, status = 200): HttpResponse {
 return {status, headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'},body:{kind:'text',data:JSON.stringify(value)}};
}
export type NativeRequest = {
  method: string;
  path: string;
  host: string;
  origin: string;
  body: string;
  byteLength?: number;
};
export type NativeResponse = {
  status: number;
  mime: string;
  data: string;
  binary?: boolean;
};
export type BrowserResources = Record<string, NativeResponse>;
export type NativeHandler = (req: NativeRequest) => NativeResponse;
export interface HttpApplication {
  handle: NativeHandler;
  expired(): boolean;
}
export type ApplicationFactory = (
  host: string,
  token: string,
) => HttpApplication;

import type {FilePort} from './file-port.ts';
// The browser receives indices, never a path capability. Keep this endpoint read-only.
export function directoryApp(host:string,token:string,assets:BrowserResources,fs:FilePort,dir:string):HttpApplication {
 const names:string[]=[];
 let deadline=new Date().getTime()+120000;
 const reply=(status:number,data=''):NativeResponse=>({status,data,mime:'text/plain; charset=utf-8'});
 return {
  expired:()=>new Date().getTime()>deadline,
  handle(req){
   if(req.host!==host || (req.origin && req.origin!=='http://'+host))return reply(403);
   if(req.method==='GET' && Object.prototype.hasOwnProperty.call(assets,req.path))return assets[req.path];
   if(req.method!=='POST'||req.origin!=='http://'+host||req.body!==token)return reply(403);
   deadline=new Date().getTime()+120000;
   if(req.path==='/ping')return reply(200);
   if(req.path==='/close'){deadline=new Date().getTime()+3500;return reply(200);}
   try{
    if(req.path==='/list'){
     if(!names.length)for(const entry of fs.listEntries(dir)){
      if(entry.kind==='file' && /\.(md|markdown)$/i.test(entry.name))names.push(entry.name);
     }
     return reply(200,JSON.stringify(names));
    }
    const match=/^\/read\/(\d+)$/.exec(req.path);
    if(match && names[+match[1]])return reply(200,fs.readText(fs.join(dir,names[+match[1]])));
    return reply(404);
   }catch(e){return reply(500);}
  }
 };
}
