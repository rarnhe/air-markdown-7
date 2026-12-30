export type HttpRequest = {
  method: string;
  path: string;
  host: string;
  origin: string;
  body: string;
  byteLength?: number;
};
export type HttpResponse = {
  status: number;
  mime: string;
  data: string;
  binary?: boolean;
};
export type BrowserResources = Record<string, HttpResponse>;
export type HttpHandler = (req: HttpRequest) => HttpResponse;
export interface HttpApplication {
  handle: HttpHandler;
  expired(): boolean;
}
export type ApplicationFactory = (
  host: string,
  token: string,
) => HttpApplication;
