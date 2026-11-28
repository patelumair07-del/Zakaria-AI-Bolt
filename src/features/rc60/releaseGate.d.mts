export type ReleaseGateId =
 | "build" | "browser" | "hosting" | "rollback" | "identity" | "privacy"
 | "devices" | "parity" | "scholar" | "ai" | "publishing" | "permission";
export type ReleaseGate = Readonly<{id:ReleaseGateId;label:string}>;
export type ReleaseEvidence = {
 id:ReleaseGateId;
 candidate:string;
 status:"passed"|"failed"|"pending";
 reference:string;
 reviewedBy:string;
};
export type ReleaseGateStatus = "missing"|"stale"|"passed"|"failed"|"pending";
export type ReleaseEvaluation = {
 candidate:string;
 gates:Array<ReleaseGate & {status:ReleaseGateStatus}>;
 outstanding:ReleaseGateId[];
 documented:boolean;
 productionApproval:false;
 message:string;
};
export const RELEASE_GATES: readonly ReleaseGate[];
export function evaluateRelease(candidate:string,entries:ReleaseEvidence[]):ReleaseEvaluation;
