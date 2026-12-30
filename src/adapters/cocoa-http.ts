import {LIFECYCLE_CHECK_MS} from '../ports/http-port.ts';
import {base64,type Bytes,bytes,utf8Text} from '../ports/file-port.ts';
import {json} from '../ports/http-port.ts';
import type {HttpHandler,HttpRequest,HttpResponse} from '../ports/http-port.ts';
declare const ObjC:any;
declare const $:any;
/** Direct Darwin TCP calls through JXA's C bridge. No child HTTP server. */
export function serveCocoaHttp(port:number,handler:HttpHandler,ready:(port:number)=>void,shouldStop:()=>boolean){
 ObjC.import('Foundation');
 const bind=(name:string,ret:string,args:string[])=>ObjC.bindFunction(name,[ret,args]);
 bind('socket','int',['int','int','int']);bind('bind','int',['int','void*','int']);
 bind('listen','int',['int','int']);bind('accept','int',['int','void*','void*']);
 bind('poll','int',['void*','int','int']);
 bind('getsockname','int',['int','void*','void*']);bind('setsockopt','int',['int','int','int','void*','int']);
 bind('malloc','void*',['long']);bind('free','void',['void*']);bind('read','long',['int','void*','long']);bind('close','int',['int']);
 const memory=(values:number[])=>{const p=$.malloc(values.length);for(let i=0;i<values.length;i++)p[i]=values[i];return p;};
 const fd=Number($.socket(2,1,0));if(fd<0)throw Error('socket() failed');
 const addr=memory([16,2,port>>>8,port&255,127,0,0,1,0,0,0,0,0,0,0,0]),len=memory([16,0,0,0]),one=memory([1,0,0,0]),timeout=memory([5,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]);
 const buffer=$.malloc(65536);
 // Darwin struct pollfd: int fd, short events, short revents (8 bytes).
 const pollfd=memory([fd&255,(fd>>>8)&255,(fd>>>16)&255,(fd>>>24)&255,1,0,0,0]);
 try{
  $.setsockopt(fd,0xffff,4,one,4); // SO_REUSEADDR
  if(Number($.bind(fd,addr,16))!==0||Number($.listen(fd,32))!==0||Number($.getsockname(fd,addr,len))!==0)throw Error('Cannot listen on 127.0.0.1:'+port);
  ready((Number(addr[2])&255)*256+(Number(addr[3])&255));
  while(!shouldStop()){
   const available=Number($.poll(pollfd,1,LIFECYCLE_CHECK_MS));
   if(available===0)continue;
   if(available<0)throw Error('poll() failed');
   const client=Number($.accept(fd,null,null));if(client<0)throw Error('accept() failed');
   try{
    $.setsockopt(client,0xffff,0x1022,one,4); // SO_NOSIGPIPE
    $.setsockopt(client,0xffff,0x1006,timeout,16); // SO_RCVTIMEO
    $.setsockopt(client,0xffff,0x1005,timeout,16); // SO_SNDTIMEO
    const read=():Bytes|null=>{
     const n=Number($.read(client,buffer,65536));if(n<=0)return null;
     const out=bytes(n);for(let i=0;i<n;i++)out[i]=Number(buffer[i])&255;return out;
    };
    let res;try{const req=readHttpRequest(read);if(!req)continue;res=handler(req);}catch(e){res=json({error:String(e)},400);}
    const p=res.body;
     const data=p.kind==='text'?$.NSString.stringWithString(p.data).dataUsingEncoding($.NSUTF8StringEncoding):$.NSData.alloc.initWithBase64EncodedStringOptions(p.kind==='base64'?p.data:base64(p.data),0);
     const header=$.NSString.stringWithString(wireHeader(res,Number(data.length))).dataUsingEncoding($.NSUTF8StringEncoding);
    const handle=$.NSFileHandle.alloc.initWithFileDescriptorCloseOnDealloc(client,false);
    handle.writeData(header);handle.writeData(data);
   }catch(e){console.log('HTTP connection closed: '+String(e));}
   finally{$.close(client);}
  }
 }finally{$.free(pollfd);$.free(buffer);$.free(addr);$.free(len);$.free(one);$.free(timeout);$.close(fd);}
}

const HEAD_LIMIT=64*1024,BODY_LIMIT=2*1024*1024;
export function decodeHeader(raw:Bytes){
 const lines=utf8Text(raw).split('\r\n'),start=lines.shift()||'',m=/^([A-Z]+) (\/[^\s]*) HTTP\/1\.[01]$/.exec(start);
 if(!m)throw Error('Invalid HTTP request line');
 const headers:{[key:string]:string}={};
 for(let i=0;i<lines.length;i++){const line=lines[i];if(!line)continue;const p=line.indexOf(':');if(p<1)throw Error('Invalid header');const name=line.slice(0,p).toLowerCase(),value=line.slice(p+1).trim();if(!/^[a-z0-9-]+$/.test(name)||headers[name]!==undefined)throw Error('Invalid or duplicate header');headers[name]=value;}
 if(headers['transfer-encoding'])throw Error('Transfer-Encoding unsupported');
 if(headers['content-length']!==undefined&&!/^\d+$/.test(headers['content-length']))throw Error('Invalid body length');
 const len=headers['content-length']===undefined?0:Number(headers['content-length']);
 if(!Number.isSafeInteger(len)||len<0||len>BODY_LIMIT)throw Error('Invalid body length');
 return {method:m[1],url:m[2],headers,length:len};
}
export function readHttpRequest(read:()=>Bytes|null):HttpRequest|null{
 const header:number[]=[];let parsed:ReturnType<typeof decodeHeader>|null=null,body:Bytes|null=null,pos=0;
 for(;;){
  const chunk=read();if(!chunk||!chunk.length){if(!header.length&&!parsed)return null;throw Error('Incomplete HTTP request');}
  let i=0;
  if(!parsed){
   for(;i<chunk.length;i++){
    header.push(chunk[i]);const n=header.length;if(n>HEAD_LIMIT)throw Error('HTTP headers too large');
    if(n>=4&&header[n-4]===13&&header[n-3]===10&&header[n-2]===13&&header[n-1]===10){parsed=decodeHeader(header.slice(0,-4));body=bytes(parsed.length);i++;break;}
   }
  }
  if(parsed&&body){
   for(;i<chunk.length&&pos<body.length;i++)body[pos++]=chunk[i];
   if(pos===body.length)return {method:parsed.method,url:parsed.url,headers:parsed.headers,body};
  }
 }
}
export function wireHeader(res:HttpResponse,length:number):string{
 const reasons:{[code:number]:string}={200:'OK',302:'Found',400:'Bad Request',403:'Forbidden',404:'Not Found',405:'Method Not Allowed',409:'Conflict',415:'Unsupported Media Type',500:'Internal Server Error'};
 return 'HTTP/1.1 '+res.status+' '+(reasons[res.status]||'Response')+'\r\n'+Object.keys(res.headers).map(k=>k+': '+res.headers[k]+'\r\n').join('')+'Content-Length: '+length+'\r\nConnection: close\r\n\r\n';
}
