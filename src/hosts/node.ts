import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createNodeFilePort,compileBrowserScript} from '../adapters/node-fs.ts';
import {createNodeHttpServer,openNodeBrowser,serveNodeHttp} from '../adapters/node-http.ts';
import {json,type HttpHandler,type HttpResponse,type Payload} from '../ports/http-port.ts';

const ROOT=fileURLToPath(new URL('../../',import.meta.url));
const ASSETS=join(ROOT,'assets');
const vendors=[
 ['https://cdn.jsdelivr.net/npm/marked/marked.min.js','/vendor/marked.js','marked/lib/marked.umd.js','text/javascript; charset=utf-8'],
 ['https://cdn.jsdelivr.net/npm/dom-to-image-more@3.5.0/dist/dom-to-image-more.min.js','/vendor/dom-to-image-more.js','dom-to-image-more/dist/dom-to-image-more.min.js','text/javascript; charset=utf-8'],
 ['https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js','/vendor/katex.js','katex/dist/katex.min.js','text/javascript; charset=utf-8'],
 ['https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/contrib/auto-render.min.js','/vendor/auto-render.js','katex/dist/contrib/auto-render.min.js','text/javascript; charset=utf-8'],
 ['https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js','/vendor/mermaid.js','mermaid/dist/mermaid.min.js','text/javascript; charset=utf-8'],
 ['https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css','/vendor/katex.min.css','katex/dist/katex.min.css','text/css; charset=utf-8']
] as const;
const javascript='text/javascript; charset=utf-8';
const text=(data:string):Payload=>({kind:'text',data});
function ok(type:string,body:Payload):HttpResponse{
 return {status:200,headers:{'Content-Type':type,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Cross-Origin-Resource-Policy':'same-origin'},body};
}

/** Only explicit assets and the KaTeX font inventory are served, never a disk path
 * supplied by the browser. The export-only dependency payload is separate from the page. */
export function createApplication(){
 const fs=createNodeFilePort(), deps=join(ROOT,'node_modules');
 const routes=new Map<string,()=>HttpResponse>();
 function lazy(path:string,load:()=>HttpResponse){
  let cached:HttpResponse|undefined;
  routes.set(path,()=>cached??=load());
 }
 let html=fs.readText(join(ASSETS,'index.html'));
 for(const [cdn,url,file,mime] of vendors){
  if(fs.stat(join(deps,file))!=='file')throw Error('Missing dependency: '+file+'. Run npm ci.');
  // Replace only the FIRST occurrence (the page resource, not the export template).
  const anchor=cdn.endsWith('.css')?'href="'+cdn+'"':'src="'+cdn+'"';
  if(!html.includes(anchor))throw Error('Missing page resource: '+url);
  html=html.replace(anchor,anchor.replace(cdn,url));
  lazy(url,()=>ok(mime,{kind:'bytes',data:fs.readBytes(join(deps,file),16*1024*1024)}));
 }
 const fonts=join(deps,'katex','dist','fonts');
 for(const entry of fs.listEntries(fonts)){
  const m=/^[\w.-]+\.(woff2?|ttf)$/.exec(entry.name);
  if(entry.kind!=='file'||!m)continue;
  lazy('/vendor/fonts/'+entry.name,()=>ok('font/'+m[1],{kind:'bytes',data:fs.readBytes(join(fonts,entry.name),1024*1024)}));
 }
 const css=fs.readText(join(deps,'katex','dist','katex.min.css'));
 for(const m of css.matchAll(/url\((fonts\/[\w.-]+)\)/g)){
  if(!routes.has('/vendor/'+m[1]))throw Error('Missing KaTeX font: '+m[1]);
 }
 for(const name of ['i18n','workspace']){
  lazy('/'+name+'.js',()=>ok(javascript,text(compileBrowserScript(join(ROOT,'src','core',name+'.ts')))));
 }
 // Exported documents must remain usable after the editor server exits.
 // Build the KaTeX export dependencies separately, fetched only on export.
 lazy('/export-katex.json',()=>{
 const offlineCss=css.replace(/url\((fonts\/[\w.-]+)\)/g,(_match,file:string)=>{
  const data=fs.readBytes(join(deps,'katex','dist',file),1024*1024);
  return 'url(data:font/'+file.split('.').pop()+';base64,'+Buffer.from(data).toString('base64')+')';
 });
 return json({css:offlineCss,scripts:[
  fs.readText(join(deps,'katex','dist','katex.min.js')),
  fs.readText(join(deps,'katex','dist','contrib','auto-render.min.js'))
 ]});
 });
 html=html.replace('</head>','<meta name="markdown-editor-node" content="1">\n</head>');
 const page=ok('text/html; charset=utf-8',text(html));
 lazy('/',()=>page);lazy('/index.html',()=>page);
 // The original icon is an inline SVG data URL; no favicon route is necessary.
 const handle:HttpHandler=req=>{
  if(req.method!=='GET'&&req.method!=='HEAD')return json({error:'Method not allowed'},405);
  const path=req.url.split('?')[0];
  if(path==='/health')return json({ready:true,protocol:1});
  return routes.get(path)?.()??json({error:'Not found'},404);
 };
 return {handle,paths:[...routes.keys()],get server(){return createNodeHttpServer(handle)}};
}

function parseArgs(args:string[]){
 let port=8787,open=true;
 for(let i=0;i<args.length;i++){
  if(args[i]==='--no-open')open=false;
  else if(args[i]==='--port'){
   const raw=args[++i];
   if(!raw||!/^\d+$/.test(raw)||Number(raw)>65535)throw Error('--port requires an integer from 0 to 65535');
   port=Number(raw);
  }else throw Error('Unknown argument: '+args[i]);
 }
 return {port,open};
}

function start(){
 const {port,open}=parseArgs(process.argv.slice(2));
 const {handle}=createApplication();
 const server=serveNodeHttp(port,handle,bound=>{
  const url='http://127.0.0.1:'+bound+'/';
  console.log('Markdown Editor: '+url);
  if(open)openNodeBrowser(url);
 });
 server.on('error',e=>{console.error('Server startup failed:',e.message);process.exitCode=1;});
 const stop=()=>{server.close();server.closeIdleConnections();};
 process.once('SIGINT',stop);process.once('SIGTERM',stop);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{start();}catch(e){console.error(e instanceof Error?e.message:String(e));process.exitCode=1;}
}
