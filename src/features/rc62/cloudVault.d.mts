import type {EncryptedEnvelope} from "../rc32/vaultBackup";
export type CloudRow={id:string;user_id:string;slot:"primary";envelope:EncryptedEnvelope};
export type CloudConfig={base:string;key:string;userId:string;token:string;current:()=>boolean};
export function validateCloudEnvelope(value:unknown):EncryptedEnvelope;
export function validateVaultRows(value:unknown,userId:string):CloudRow|null;
export function createVaultClient(config:CloudConfig,readJson:(r:Response,max:number,s:AbortSignal)=>Promise<unknown>,fetcher?:typeof fetch):{read(signal:AbortSignal):Promise<CloudRow|null>;create(envelope:EncryptedEnvelope,signal:AbortSignal):Promise<CloudRow>};
