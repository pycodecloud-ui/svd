declare module 'node-fetch' {
 interface RequestInit {
 method?: string;
 headers?: Record<string, string>;
 body?: any;
 signal?: any;
 timeout?: number;
 }

 interface Response {
 ok: boolean;
 status: number;
 statusText: string;
 json(): Promise<any>;
 text(): Promise<string>;
 }

 function fetch(url: string, init?: RequestInit): Promise<Response>;

 export default fetch;
}
