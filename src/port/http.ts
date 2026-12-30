export type RequestData = {
  method: string;
  path: string;
  host: string;
  origin: string;
  body: string;
};
export type ResponseData = {
  status: number;
  mime: string;
  data: string;
  binary?: boolean;
};
export type Resources = Record<string, ResponseData>;
export type StoragePort = {
  pick: () => string;
  createAndRead: (dir: string, name: string, text: string) => string;
};
export type Handler = (req: RequestData) => ResponseData;
