import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

// Extracted from the verified cscript artifact of Actions 52702320436.
// Compare the canonical JSON so Git line-ending conversion is harmless.
export function components() {
  const values:Record<string,string> = JSON.parse(
    readFileSync(new URL("./scripts/com-amd64.json", import.meta.url), "utf8"),
  );
  if (
    createHash("sha256").update(JSON.stringify(values)).digest("hex") !==
    "8824ae8bdcd159bf20d04e3b8a699067e8295b61d4cc42e60abc65d6a43b688b"
  )
    throw Error("COM integrity check failed: restore scripts/com-amd64.json");
  for (const name of ["WshHttpServer.dll", "WshHttpServer.core.dll"]) {
    const pe = Buffer.from(values[name], "base64");
    const offset = pe.readUInt32LE(60);
    if (
      pe.toString("ascii", 0, 2) !== "MZ" ||
      pe.readUInt32LE(offset) !== 0x4550 ||
      pe.readUInt16LE(offset + 4) !== 0x8664
    )
      throw Error("Wrong COM architecture: " + name);
  }
  return values;
}
import {build} from 'esbuild';
import ts from 'typescript';
import {parse} from 'acorn';
import {mkdirSync,writeFileSync,chmodSync,rmSync} from 'node:fs';
import {createApplication} from './src/hosts/node.ts';
import {materializeBytes} from './src/ports/file-port.ts';
import type {BrowserResources} from './src/ports/http-port.ts';

const app=createApplication(),assets:BrowserResources={};
for(const path of app.paths){
 if(path==='/index.html')continue;
 const out=app.handle({method:'GET',url:path,headers:{},body:[]});
 const p=out.body;
 const bytes=p.kind==='bytes'?Buffer.from(materializeBytes(p.data)):
  Buffer.from(path==='/'?p.data.replace('</head>','<meta name="air-native"><\/head>'):p.data,'utf8');
 assets[path]={status:200,mime:out.headers['Content-Type'],binary:true,data:bytes.toString('base64')};
}
const prefix='var ASSETS='+JSON.stringify(assets)+';\n';
async function bundle(name:string){
 const result=await build({entryPoints:['src/hosts/'+name+'.ts'],bundle:true,write:false,format:'iife',
  globalName:name==='jxa'?'AirJxa':undefined,charset:'ascii',target:'es2015'});
 return result.outputFiles[0].text;
}
const service=prefix+await bundle('jxa')+'\nfunction run(argv){return AirJxa.run(argv)}\n';
const native=components();
const id=createHash('sha256').update(JSON.stringify(native)).digest('hex').slice(0,20);
const wsh=ts.transpileModule(await bundle('wsh'),{compilerOptions:{target:ts.ScriptTarget.ES5,removeComments:true}}).outputText;
parse(wsh,{ecmaVersion:3});
if(/[^\x00-\x7f]|Object\.(defineProperty|create)|\bPromise\b/.test(wsh))throw Error('WSH incompatible');
const legacy=readFileSync('src/hosts/wsh-legacy.js','utf8');
const windows=legacy+'\nvar COMPONENTS='+JSON.stringify(native)+',CACHE_ID="'+id+'";\n'+prefix+wsh;
const action='var SERVICE='+JSON.stringify(service)+';\n'+ts.transpileModule(
 runAction.toString().replace('function runAction','function run'),{compilerOptions:{target:ts.ScriptTarget.ES2018}}).outputText;
mkdirSync('dist',{recursive:true});
rmSync('dist/markdown-editor.html',{force:true});
for(const [name,code] of Object.entries({cscript:windows,osascript:'#!/usr/bin/osascript -lJavaScript\n'+service,automator:action})){
 const path='dist/AirMarkdown7_'+name+'.js';
 writeFileSync(path,code);
 if(name==='osascript')chmodSync(path,0o755);
 console.log(path,Buffer.byteLength(code));
}
declare const ObjC:any,$:any,SERVICE:string;
function runAction(input: unknown, parameters: unknown) {
  ObjC.import("Foundation");
  const task = $.NSTask.alloc.init,
    stdin = $.NSPipe.pipe,
    stdout = $.NSPipe.pipe;
  task.launchPath = "/usr/bin/osascript";
  const probe =
    ObjC.unwrap(
      $.NSProcessInfo.processInfo.environment.objectForKey("AIR_MD_PROBE"),
    ) === "1";
  task.arguments = probe
    ? ["-l", "JavaScript", "-", "--probe"]
    : ["-l", "JavaScript", "-"];
  task.currentDirectoryPath =
    $.NSFileManager.defaultManager.currentDirectoryPath;
  task.standardInput = stdin;
  task.standardOutput = stdout;
  task.standardError = $.NSFileHandle.fileHandleWithNullDevice;
  task.launch;
  try {
    stdin.fileHandleForWriting.writeData($(SERVICE).dataUsingEncoding(4));
    stdin.fileHandleForWriting.closeFile;
    const answer = ObjC.unwrap(
      $.NSString.alloc.initWithDataEncoding(
        stdout.fileHandleForReading.availableData,
        4,
      ),
    );
    if (probe && /^http:\/\/127\.0\.0\.1:/.test(answer)) {
      $.NSFileHandle.fileHandleWithStandardOutput.writeData(
        $(answer).dataUsingEncoding(4),
      );
      return input;
    }
    if (answer !== "READY\n") throw Error("START_FAILED");
    return input;
  } catch (e) {
    if (task.running) task.terminate;
    throw e;
  }
}
