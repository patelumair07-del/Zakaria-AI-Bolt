export type AttemptTicket={controller:AbortController};
export function createAttemptGate(makeController?:()=>AbortController):{
 begin():AttemptTicket;valid(ticket:AttemptTicket):boolean;finish(ticket:AttemptTicket):void;cancel():void;busy():boolean;
};
