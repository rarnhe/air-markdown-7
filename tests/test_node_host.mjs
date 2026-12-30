import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFileSync,readdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {request} from 'node:http';
import {Script} from 'node:vm';
import {createNodeFilePort,compileBrowserScript} from '../src/adapters/node-fs.ts';

test('src layout matches the exact requested file list; assets contain only index.html',()=>{
 const actual=readdirSync('src',{recursive:true,withFileTypes:true}).filter(e=>e.isFile()).map(e=>join(e.parentPath,e.name).replaceAll('\\','/')).sort();
 const expected=[
  'adapters/activex-fs.ts','adapters/activex-http-source.ts','adapters/activex-http.ts',
  'adapters/cocoa-fs.ts','adapters/cocoa-http.ts','adapters/node-fs.ts','adapters/node-http.ts',
  'core/i18n.ts','core/workspace.ts','hosts/jxa.ts','hosts/node.ts','hosts/wsh-legacy.js','hosts/wsh.ts',
  'ports/file-port.ts','ports/http-port.ts'
 ].map(p=>'src/'+p).sort();
 assert.deepEqual(actual,expected);
 assert.deepEqual(readdirSync('assets'),['index.html']);
});

test('Node file port preserves Unicode, raw bytes and conflict-protected updates',()=>{
 const dir=mkdtempSync(join(tmpdir(),'markdown-fs-')), fs=createNodeFilePort();
 try{
  const file=fs.join(dir,'中文.md');
  assert.equal(fs.stat(file),'missing');
  fs.replaceText(file,'中文\n😀',null);
  const observed=fs.readText(file);
  assert.equal(observed,'中文\n😀');
  assert.deepEqual(Buffer.from(fs.readBytes(file,100)),Buffer.from(observed));
  assert.throws(()=>fs.replaceText(file,'overwrite',null),/changed/);
  assert.equal(fs.readText(file),observed);
  fs.replaceText(file,'updated',observed);
  assert.equal(fs.readText(file),'updated');
  assert.throws(()=>fs.readBytes(file,1),/oversized/);
  assert.deepEqual(fs.listEntries(dir),[{name:'中文.md',kind:'file'}]);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

function http(url,options={}){
 return new Promise((resolve,reject)=>{
  const req=request(url,options,res=>{res.resume();res.on('end',()=>resolve(res.statusCode));});
  req.on('error',reject);req.end();
 });
}

test('exact CLI serves local assets, rejects nonlocal requests and releases port when stopped',{timeout:30000},async t=>{
 const cwd=mkdtempSync(join(tmpdir(),'markdown-node-'));
 const child=spawn(process.execPath,[resolve('src/hosts/node.ts'),'--no-open','--port','0'],{cwd,stdio:['ignore','pipe','pipe']});
 let stdout='',stderr='',base;
 const exited=once(child,'exit');
 t.after(async()=>{if(child.exitCode===null&&child.signalCode===null){child.kill();await exited;}rmSync(cwd,{recursive:true,force:true});});
 child.stderr.on('data',b=>stderr+=b);
 base=await new Promise((resolve,reject)=>{
  child.stdout.on('data',b=>{stdout+=b;const m=/http:\/\/127\.0\.0\.1:\d+\//.exec(stdout);if(m)resolve(m[0]);});
  child.on('error',reject);child.on('exit',code=>reject(Error('Host exited '+code+': '+stderr)));
 });
 assert.deepEqual(await (await fetch(base+'health')).json(),{ready:true,protocol:1});
 const html=await fetch(base);assert.match(html.headers.get('content-type'),/text\/html/);
 const markup=await html.text();
 assert.match(markup,/<textarea id="editor"/);
 assert.match(markup,/<script src="i18n.js"><\/script>/);
 assert.match(markup,/<script src="workspace.js"><\/script>/);
 for(const path of ['marked.js','dom-to-image-more.js','katex.js','auto-render.js','mermaid.js','katex.min.css']){
  const response=await fetch(base+'vendor/'+path);assert.equal(response.status,200,path);
  assert.ok((await response.arrayBuffer()).byteLength>100,path);
  assert.match(markup,new RegExp('/vendor/'+path.replaceAll('.','\\.')));
 }
 for(const name of ['i18n','workspace']){
  const script=await fetch(base+name+'.js');assert.match(script.headers.get('content-type'),/javascript/);
  const source=await script.text();
  assert.equal(source,compileBrowserScript('src/core/'+name+'.ts'));
  assert.doesNotThrow(()=>new Script(source));
 }
 const exp=await (await fetch(base+'export-katex.json')).json();
 assert.match(exp.css,/data:font\/woff2;base64,/);assert.equal(exp.scripts.length,2);
 assert.ok(exp.scripts.every(code=>code.length>100));
 const font=await fetch(base+'vendor/fonts/KaTeX_Main-Regular.woff2');
 assert.equal(font.status,200);assert.equal(font.headers.get('content-type'),'font/woff2');
 assert.equal(Buffer.from(await font.arrayBuffer()).subarray(0,4).toString(),'wOF2');
 for(const path of ['package.json','src/core/workspace.ts','node_modules/marked/package.json','vendor/fonts/not-a-font','%2e%2e%2fREADME.md','dist/markdown-editor.html']){
  assert.equal(await http(base+path),404,path);
 }
 assert.equal(await http(base,{headers:{Host:'evil.example'}}),403);
 assert.equal(await http(base,{headers:{Origin:'https://evil.example'}}),403);
 assert.equal(await http(base,{method:'POST'}),405);
 assert.equal(await http(base,{method:'HEAD'}),200);
 assert.deepEqual(readdirSync(cwd),[]);
 const duplicate=spawn(process.execPath,[resolve('src/hosts/node.ts'),'--no-open','--port',new URL(base).port],{stdio:'ignore'});
 assert.equal((await once(duplicate,'exit'))[0],1,'occupied port must fail rather than open another tab');
 child.kill();await exited;
 await assert.rejects(fetch(base+'health',{signal:AbortSignal.timeout(3000)}));
});
