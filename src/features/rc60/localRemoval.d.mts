export type InventoryRecord={readonly key:string;readonly label:string;readonly group:string;readonly vault:boolean};
export type RemovalTicket={key:string;label:string;vault:boolean;cancel():void;commit(phrase:string,acknowledged:boolean):{status:"removed"|"uncertain"}};
export function prepareLocalRemoval(store:Pick<Storage,"getItem"|"removeItem">,records:readonly InventoryRecord[],key:string,guest:()=>boolean):RemovalTicket;
