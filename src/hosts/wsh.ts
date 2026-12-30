import {createActiveXFilePort} from '../adapters/activex-fs.ts';
import {serveRegFreeHttp} from '../adapters/activex-http.ts';
import type {HttpHandler} from '../ports/http-port.ts';
declare const WScript:any;
declare const ActiveXObject:any;

/** Native host wiring; requires a verified registration-free COM component and bundling. */
export function runWsh(manifest:string, port:number, handler:HttpHandler, shouldStop:()=>boolean){
 const shell=new ActiveXObject('WScript.Shell');
 serveRegFreeHttp(manifest,port,handler,bound=>{
  const url='http://127.0.0.1:'+bound+'/';
  WScript.Echo(url);shell.Run('rundll32.exe url.dll,FileProtocolHandler '+url,1,false);
 },shouldStop);
}
export {createActiveXFilePort};
