// One cancellable authentication attempt per tab; no credentials retained here.
export function createAttemptGate(makeController=()=>new AbortController()){
 let current=null;
 return {
  begin(){
   if(current)throw Error("An account request is already in progress.");
   const controller=makeController(),ticket={controller};
   current=ticket;return ticket;
  },
  valid(ticket){return !!ticket&&current===ticket&&!ticket.controller.signal.aborted},
  finish(ticket){if(current===ticket)current=null},
  cancel(){const previous=current;current=null;if(previous)previous.controller.abort()},
  busy(){return current!==null}
 };
}
