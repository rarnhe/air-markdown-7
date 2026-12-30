import {base64,utf8} from '../ports/file-port.ts';
import {json} from '../ports/http-port.ts';
import type {HttpHandler,HttpRequest,HttpResponse} from '../ports/http-port.ts';
import {WSH_HTTP_CLSID,WSH_HTTP_PROGID,type WshArch} from './activex-http-source.ts';
declare const ActiveXObject:any;
/** Registration-free in-process COM HTTP adapter. Uses an explicit manifest,
 * an adjacent external manifest+DLL pair. Native packaging is deferred.
 */
type Diagnostics={
 record(name:string,elapsed:number):void;
 isProfiling?():boolean;
 recordDeferred?(name:string,value:number,unit?:string):void;
 measureDeferred?<T>(name:string,work:()=>T):T;
};
type NativeTransport={server:any;actCtx:any;port:number;};
let prepared:NativeTransport|null=null;
const prefix=(port:number)=>'http://127.0.0.1:'+port+'/';
function hostArch(env:any):WshArch{
 return String(env.Item('PROCESSOR_ARCHITECTURE')||'').toLowerCase()==='x86'?'x86':'amd64';
}
function resolveHttpManifest(fso:any,shell:any,env:any,explicitManifest:string,scriptDir:string,arch:WshArch,diagnostics?:Diagnostics):string{
 const started=Date.now();
 let resolved='';
 if(explicitManifest){
  resolved=explicitManifest;
 }else{
  if(scriptDir){
   const adjManifest=String(fso.BuildPath(scriptDir,'WshHttpServer.manifest'));
   const adjDll=String(fso.BuildPath(scriptDir,'WshHttpServer.dll'));
   if(fso.FileExists(adjManifest)&&fso.FileExists(adjDll))resolved=adjManifest;
  }
  if(!resolved)throw Error('Registration-free HTTP COM manifest required (native packaging is not part of the Node MVP).');
 }
 if(diagnostics)diagnostics.record('http.com.resolve',Date.now()-started);
 return resolved;
}
function validateNativeManifest(path:string,arch:WshArch,diagnostics?:Diagnostics):string{
 const started=Date.now(),fso=new ActiveXObject('Scripting.FileSystemObject');
 if(!path)throw Error('HTTP requires a WshHttpServer.manifest path');
 const manifest=String(fso.GetAbsolutePathName(path));
 if(!/\.manifest$/i.test(manifest)||!fso.FileExists(manifest))throw Error('HTTP manifest not found: '+manifest);
 const parentDir=String(fso.GetParentFolderName(manifest));
 const dll=String(fso.BuildPath(parentDir,'WshHttpServer.dll'));
 if(!fso.FileExists(dll))throw Error('HTTP DLL not found beside manifest: '+dll);
 const coreDll=String(fso.BuildPath(parentDir,'WshHttpServer.core.dll'));
 const filesToCheck=fso.FileExists(coreDll)?[manifest,dll,coreDll]:[manifest,dll];
 for(const file of filesToCheck){
  if(Number(fso.GetFile(file).Attributes)&1024)throw Error('Unexpected reparse point in native HTTP component: '+file);
 }
 const doc=new ActiveXObject('Msxml2.DOMDocument.6.0');
 doc.async=false;doc.resolveExternals=false;doc.validateOnParse=false;
 doc.setProperty('ProhibitDTD',true);
 doc.setProperty('SelectionNamespaces',"xmlns:a='urn:schemas-microsoft-com:asm.v1'");
 if(!doc.load(manifest))throw Error('Invalid HTTP manifest XML: '+manifest);
 const identity=doc.selectSingleNode('/a:assembly/a:assemblyIdentity');
 const files=doc.selectNodes('/a:assembly/a:file');
 const entry=doc.selectSingleNode('/a:assembly/a:file/a:comClass');
 const archLabel=arch==='amd64'?'x64':'x86';
 if(!identity||String(identity.getAttribute('name'))!=='WshHttpServer'||String(identity.getAttribute('processorArchitecture')||'').toLowerCase()!==arch||
    Number(files.length)!==1||String(files.item(0).getAttribute('name'))!=='WshHttpServer.dll'||
    Number(doc.selectNodes('/a:assembly/a:file/a:comClass').length)!==1||!entry||
    String(entry.getAttribute('progid'))!==WSH_HTTP_PROGID||
    String(entry.getAttribute('clsid')).toUpperCase()!==WSH_HTTP_CLSID||
    Number(doc.selectNodes('/a:assembly/*').length)!==2||Number(files.item(0).selectNodes('*').length)!==1)
  throw Error('Invalid '+archLabel+' WshHttpServer manifest identity: '+manifest);
 if(diagnostics)diagnostics.record('http.com.manifest',Date.now()-started);
 return manifest;
}
function createNativeTransport(manifestPath:string,port:number,diagnostics?:Diagnostics,scriptDir=''):NativeTransport{
 const fso=new ActiveXObject('Scripting.FileSystemObject'),shell=new ActiveXObject('WScript.Shell'),env=shell.Environment('PROCESS');
 const arch=hostArch(env);
 const resolvedPath=resolveHttpManifest(fso,shell,env,manifestPath,scriptDir,arch,diagnostics);
 const manifest=validateNativeManifest(resolvedPath,arch,diagnostics);
 const activationStarted=Date.now();
 const actCtx=new ActiveXObject('Microsoft.Windows.ActCtx');
 actCtx.Manifest=manifest;
 const server=actCtx.CreateObject(WSH_HTTP_PROGID);
 if(diagnostics)diagnostics.record('http.com.activation',Date.now()-activationStarted);
 const bindStarted=Date.now();
 let selected=port;
 if(port===0){
  try{
   server.Start(prefix(0));
   const bound=Number(server.BoundPort||0);
   if(!Number.isFinite(bound)||bound<=0||bound>65535)throw Error('Server did not report a bound loopback port');
   selected=bound;
  }catch(zeroErr){
   try{server.Stop();}catch(_){}
   let lastError=String(zeroErr);
   for(let attempt=0;attempt<24;attempt++){
    selected=49152+Math.floor(Math.random()*16384);
    try{server.Start(prefix(selected));lastError='';break;}
    catch(e){lastError=String(e);}
   }
   if(lastError)throw Error('Cannot bind loopback port: '+lastError);
  }
 }else{
  try{server.Start(prefix(port));}
  catch(e){throw Error('Cannot bind '+prefix(port)+': '+String(e));}
 }
 if(diagnostics)diagnostics.record('http.tcp.bind',Date.now()-bindStarted);
 if(!server.IsRunning)throw Error('RegFree COM HTTP server did not enter running state');
 return {actCtx,server,port:selected};
}
export function prepareRegFreeHttp(manifestPath:string,port:number,diagnostics?:Diagnostics,scriptDir=''){
 if(prepared)throw Error('HTTP transport already prepared');
 prepared=createNativeTransport(manifestPath,port,diagnostics,scriptDir);
}
export function cancelRegFreeHttpPreparation(){
 const active=prepared;prepared=null;
 if(active)active.server.Stop();
}
function requestFromCom(req:any):HttpRequest{
 const headers:{[key:string]:string}={};
 const host=String(req.Host||''),origin=String(req.Origin||'');
 const contentType=String(req.ContentType||''),generation=String(req.CadGeneration||'');
 if(host)headers.host=host;
 if(origin)headers.origin=origin;
 if(contentType)headers['content-type']=contentType;
 if(generation)headers['x-cad-generation']=generation;
 return {method:String(req.Method),url:String(req.RawUrl),headers,body:utf8(String(req.Body||''))};
}
const forwardedResponseHeaders=['Cache-Control','X-Content-Type-Options','Cross-Origin-Resource-Policy','Content-Security-Policy','Location'];
export function sendResponse(req:any,response:HttpResponse,diagnostics?:Diagnostics,requestId?:number,requestUrl?:string){
 const profiling=!!diagnostics?.isProfiling?.();
 const started=Date.now();
 const timed=<T>(name:string,work:()=>T):T=>profiling&&diagnostics?.measureDeferred?diagnostics.measureDeferred(name,work):work();
 const headers=timed('http.response.headers.prepare',()=>{
 let headers='';
 for(const name of forwardedResponseHeaders){
  const value=response.headers[name];
  if(value===undefined)continue;
  if(/[\r\n]/.test(value))throw Error('Invalid HTTP response header: '+name);
  headers+=name+': '+value+'\r\n';
 }
 return headers;
 });
 const contentType=response.headers['Content-Type']||'application/octet-stream';
 const mode=response.body.kind;
 const bytesPayload=response.body.kind==='bytes'?response.body.data:null;
 const encoded=bytesPayload!==null?timed('http.response.base64.encode',()=>base64(bytesPayload)):null;
 const sent=timed('http.response.com.send',()=>mode==='text'
  ?req.SendText(response.status,response.body.data,contentType,headers)
  :req.SendBase64(response.status,mode==='base64'?response.body.data:encoded,contentType,headers));
 if(profiling){
  diagnostics?.recordDeferred?.('http.response.total.'+mode,Date.now()-started);
  const size=response.body.data.length;
  diagnostics?.recordDeferred?.('http.request.'+requestId+' response '+mode+' status='+response.status+' path='+JSON.stringify((requestUrl||'').split('?')[0]),size,mode==='bytes'?'bytes':'chars');
 }
 if(!sent)throw Error('HTTP response failed: '+mode);
}
export function serveRegFreeHttp(manifestPath:string,port:number,handler:HttpHandler,ready:(port:number)=>void,shouldStop:()=>boolean,diagnostics?:Diagnostics,scriptDir=''){
 const active=prepared||createNativeTransport(manifestPath,port,diagnostics,scriptDir);
 prepared=null;
 const server=active.server;
 try{
  let requestId=0;
  ready(active.port);
  while(server.IsRunning&&!shouldStop()){
   const req=server.NextRequest(250);
   if(!req)continue;
   const id=++requestId,started=Date.now();
   let response:HttpResponse;
   try{response=handler(requestFromCom(req));}
   catch(e){response=json({error:String(e)},400);}
   diagnostics?.recordDeferred?.('http.request.'+id+'.handle',Date.now()-started);
   sendResponse(req,response,diagnostics,id,String(req.RawUrl));
  }
 }finally{server.Stop();}
}
