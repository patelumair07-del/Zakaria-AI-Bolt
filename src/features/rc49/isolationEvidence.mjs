// Only explicit authorization denial or a valid empty RLS response qualifies; transport faults do not.
export function isExpectedDenial(result,operation="signed-read-or-mutation"){
 if(!result||typeof result!=="object"||![true,false].includes(result.ok)||!Number.isInteger(result.status)||!["signed-read-or-mutation","anonymous-read","insert"].includes(operation))return false;
 if(!result.ok&&result.status===403)return true;
 if(operation==="anonymous-read"&&!result.ok&&result.status===401)return true;
 return operation!=="insert"&&result.ok&&result.status===200&&Array.isArray(result.data)&&result.data.length===0;
}
