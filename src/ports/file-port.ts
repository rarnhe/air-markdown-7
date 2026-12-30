/** Portable text/filesystem boundary, including classic WSH JScript. */
export type EntryKind='file'|'directory'|'symlink'|'other'|'missing';
export interface FileEntry {name:string;kind:EntryKind}
export interface FilePort {
 join(parent:string,name:string):string;
 stat(path:string):EntryKind;
 listEntries(path:string):FileEntry[];
 readText(path:string):string;
 readBytes(path:string,maxBytes:number):Bytes;
 signature(path:string):string;
 newId():string;
 /** Replace only if current content matches the observed content; null means missing. */
 replaceText(path:string,content:string,expected:string|null):void;
}

/** Byte primitives shared by Node, JavaScriptCore and classic JScript. */
export type Bytes=Uint8Array|number[];
/** Read-only zero-copy slice, including classic JScript number[] storage. */
export interface ByteSpan {data:Bytes;offset:number;length:number}
export type ByteView=Bytes|ByteSpan;
export function isByteSpan(value:ByteView):value is ByteSpan{
 return !Array.isArray(value)&&!(typeof Uint8Array!=='undefined'&&value instanceof Uint8Array);
}
export function byteSpan(data:Bytes,start:number,end:number):ByteSpan{
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||end<start||end>data.length)throw Error('Byte range outside input');
 return {data,offset:start,length:end-start};
}
export function materializeBytes(view:ByteView):Bytes{
 return isByteSpan(view)?sliceBytes(view.data,view.offset,view.offset+view.length):view;
}
function rawRange(view:ByteView){return isByteSpan(view)?{raw:view.data,shift:view.offset}:{raw:view,shift:0};}

export function bytes(n:number):Bytes{return typeof Uint8Array==='undefined'?new Array<number>(n):new Uint8Array(n);}
const ALPHABET='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function base64(data:ByteView):string{
 const {raw,shift}=rawRange(data),limit=shift+data.length;
 const chunks:string[]=[];let s='';
 for(let i=shift;i<limit;i+=3){
  const a=raw[i],b=i+1<limit?raw[i+1]:0,c=i+2<limit?raw[i+2]:0;
  s+=ALPHABET.charAt(a>>>2)+ALPHABET.charAt((a&3)<<4|b>>>4)+(i+1<limit?ALPHABET.charAt((b&15)<<2|c>>>6):'=')+(i+2<limit?ALPHABET.charAt(c&63):'=');
  if(s.length>=16384){chunks.push(s);s='';}
 }
 chunks.push(s);return chunks.join('');
}
export function unbase64(text:string):Bytes{
 const s=text.replace(/\s/g,'');if(s.length%4||/[^A-Za-z0-9+/=]/.test(s)||!/^[A-Za-z0-9+/]*={0,2}$/.test(s))throw Error('Invalid Base64');
 const n=s.length?((s.length/4)*3-(s.charAt(s.length-1)==='='?1:0)-(s.charAt(s.length-2)==='='?1:0)):0;
 const out=bytes(n);let j=0;
 for(let i=0;i<s.length;i+=4){const a=ALPHABET.indexOf(s.charAt(i)),b=ALPHABET.indexOf(s.charAt(i+1)),c=ALPHABET.indexOf(s.charAt(i+2))&63,d=ALPHABET.indexOf(s.charAt(i+3))&63;if(j<n)out[j++]=a<<2|b>>>4;if(j<n)out[j++]=(b&15)<<4|c>>>2;if(j<n)out[j++]=(c&3)<<6|d;}
 return out;
}
export function utf8(text:string):Bytes{
 const escaped=encodeURIComponent(text),out:number[]=[];
 for(let i=0;i<escaped.length;i++){if(escaped.charAt(i)==='%'){out.push(parseInt(escaped.slice(i+1,i+3),16));i+=2;}else out.push(escaped.charCodeAt(i));}
 if(typeof Uint8Array==='undefined')return out;
 return new Uint8Array(out);
}
export function utf8Text(data:ByteView):string{
 const {raw,shift}=rawRange(data),limit=shift+data.length;
 // Decode Unicode without TextDecoder, preserving BOM and rejecting invalid UTF-8.
 let s='',pieces:string[]=[];
 for(let i=shift;i<limit;){
  const a=raw[i++];let code=a,n=0,min=0;
  if(a>=0xf0&&a<=0xf4){code=a&7;n=3;min=0x10000;}
  else if(a>=0xe0&&a<=0xef){code=a&15;n=2;min=0x800;}
  else if(a>=0xc2&&a<=0xdf){code=a&31;n=1;min=0x80;}
  else if(a>=0x80)throw Error('Invalid UTF-8');
  for(let j=0;j<n;j++){if(i>=limit)throw Error('Invalid UTF-8 continuation');const b=raw[i++];if(b===undefined||(b&192)!==128)throw Error('Invalid UTF-8 continuation');code=(code<<6)|(b&63);}
  if(code<min||code>0x10ffff||(code>=0xd800&&code<=0xdfff))throw Error('Invalid Unicode scalar');
  if(code>0xffff){code-=0x10000;s+=String.fromCharCode(0xd800+(code>>>10),0xdc00+(code&1023));}else s+=String.fromCharCode(code);
  if(s.length>=8192){pieces.push(s);s='';}
 }
 pieces.push(s);return pieces.join('');
}
/**
 * Return a bounded byte range.
 * Typed arrays use a zero-copy view; classic JScript's number[] uses the
 * engine-native Array.slice copy because WSH has no TypedArray support.
 * Callers must treat Uint8Array results as read-only views of the source.
 */
export function sliceBytes(data:Bytes,start:number,end:number):Bytes{
 if(start<0||end<start||end>data.length)throw Error('Byte range outside input');
 if(typeof Uint8Array!=='undefined'&&data instanceof Uint8Array)
  return data.subarray(start,end);
 return (data as number[]).slice(start,end);
}
