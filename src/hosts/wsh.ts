import {createActiveXFilePort} from '../adapters/activex-fs.ts';
import {serveRegFreeHttp} from '../adapters/activex-http.ts';
import {directoryApp,type BrowserResources} from '../ports/http-port.ts';
declare const ASSETS:BrowserResources,COMPONENTS:Record<string,string>,CACHE_ID:string,WScript:any,ActiveXObject:any;
const folder=String(new ActiveXObject('Scripting.FileSystemObject').GetParentFolderName(WScript.ScriptFullName));
serveRegFreeHttp((host,token)=>directoryApp(host,token,ASSETS,createActiveXFilePort(),folder),
 WScript.Arguments.length>0 && WScript.Arguments.Item(0)==='--probe',CACHE_ID,COMPONENTS);
