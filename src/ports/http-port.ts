import type {Bytes,ByteView} from './file-port.ts';
export interface HttpRequest {method:string;url:string;headers:{[name:string]:string};body:Bytes}
export type Payload = {kind:'bytes';data:ByteView}|{kind:'base64';data:string}|{kind:'text';data:string};
export interface HttpResponse {status:number;headers:{[name:string]:string};body:Payload}
export type HttpHandler=(request:HttpRequest)=>HttpResponse;

export const LIFECYCLE_CHECK_MS = 250;
export function json(value: unknown, status = 200): HttpResponse {
 return {status, headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'},body:{kind:'text',data:JSON.stringify(value)}};
}
