export type Snapshot={serviceDate:string;sourceUrl:string;fetchedAt:string;expiresAt:number;rows:{name:string;time:string}[];approval:"not-confirmed"};
export type ReviewConfig={base:string;key:string;token:string;current:()=>boolean};
export const MAX_AGE:number;
export function londonDate(ms:number):string;
export function reviewSnapshot(value:unknown,now:number):Snapshot;
export function isCurrentSnapshot(snapshot:Snapshot|null,now:number):boolean;
export function fetchReviewSnapshot(config:ReviewConfig,readJson:(r:Response,max:number,s:AbortSignal)=>Promise<unknown>,signal:AbortSignal,fetcher?:typeof fetch,clock?:()=>number):Promise<Snapshot>;
export function reviewHandoff(snapshot:Snapshot,now:number):string;
