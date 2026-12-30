import {createCocoaFilePort} from '../adapters/cocoa-fs.ts';
import {serveCocoaHttp} from '../adapters/cocoa-http.ts';
import type {HttpHandler} from '../ports/http-port.ts';
declare const ObjC:any;
declare const $:any;

/** Native host wiring; the resource manifest and standalone build are a later phase. */
export function runJxa(port:number, handler:HttpHandler, shouldStop:()=>boolean){
 ObjC.import('Foundation');
 serveCocoaHttp(port,handler,bound=>{
  const url='http://127.0.0.1:'+bound+'/';
  console.log(url);
  const task=$.NSTask.alloc.init;
  task.launchPath='/usr/bin/open';task.arguments=[url];task.launch;
 },shouldStop);
}
export {createCocoaFilePort};
