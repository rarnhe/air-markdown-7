import {spawn,execFileSync} from 'node:child_process';
import {createInterface} from 'node:readline';
import {mkdtempSync,copyFileSync,writeFileSync,rmSync,chmodSync,readdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
const windows=process.platform==='win32';
for(const host of windows?['cscript']:['osascript','automator']){
 const dir=mkdtempSync(join(tmpdir(),'air-'));
 const name='AirMarkdown7_'+host+'.js',file=join(dir,name);
 copyFileSync(resolve('dist',name),file);
 chmodSync(file,0o755);
 writeFileSync(join(dir,'中文.MD'),'# 本机测试');
 writeFileSync(join(dir,'skip.txt'),'private');
 const cmd=windows?'cscript':host==='automator'?'osascript':file;
 const args=windows?['//nologo',file,'--probe']:host==='automator'?['-l','JavaScript',file]:['--probe'];
 const child=spawn(cmd,args,{cwd:dir,env:{...process.env,AIR_MD_PROBE:'1'},stdio:['ignore','pipe','inherit']});
 const timer=setTimeout(()=>child.kill(),60000);
 try{
  const lines=createInterface({input:child.stdout});
  const line=(await lines[Symbol.asyncIterator]().next()).value;
  assert.ok(line,'missing native URL: '+host);
  const url=new URL(line),base=url.origin;
  assert.equal(url.protocol,'http:');
  assert.equal(url.hostname,'127.0.0.1');
  assert.ok(Number(url.port)>0);
  if(windows){
   // Verify the socket actually belongs to cscript and binds only to loopback.
   const rows=execFileSync('netstat.exe',['-ano','-p','tcp'],{encoding:'utf8'})
    .split(/\r?\n/).map(line=>line.trim().split(/\s+/))
    .filter(fields=>fields[0]==='TCP' && fields[4]===String(child.pid) && fields[2]==='0.0.0.0:0');
   assert.deepEqual(rows.map(fields=>fields[1]),[url.host]);
  }
  const post=(path,body=url.hash.slice(1))=>fetch(base+path,{method:'POST',headers:{Origin:base},body,signal:AbortSignal.timeout(12000)});
  assert.match(await (await fetch(base)).text(),/air-native/);
  assert.match(await (await fetch(base+'/workspace.js')).text(),/nativeFolder/);
  assert.equal((await post('/list','bad')).status,403);
  assert.deepEqual(await (await post('/list')).json(),['中文.MD']);
  assert.equal(await (await post('/read/0')).text(),'# 本机测试');
  await post('/close');
  await delay(5000);
  await assert.rejects(fetch(base));
  assert.deepEqual(readdirSync(dir).sort(),[name,'中文.MD','skip.txt'].sort());
  console.log(host,'PASS: standalone, Unicode Markdown, access control, exit');
 }finally{clearTimeout(timer);child.kill();rmSync(dir,{recursive:true,force:true});}
}
