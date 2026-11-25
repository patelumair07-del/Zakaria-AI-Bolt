// Source-level session shape validation, not JWT signature validation or authentication.
export function parseStagingSession(data){
 if(!data||typeof data!=="object"||Array.isArray(data)||typeof data.access_token!=="string"||data.access_token.length<12||data.access_token.length>4096||!/^[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+$/.test(data.access_token)||!data.user||typeof data.user!=="object"||Array.isArray(data.user)||data.user.is_anonymous!==false||typeof data.user.id!=="string"||!/^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(data.user.id)||!Number.isInteger(data.expires_in)||data.expires_in<=15||data.expires_in>86400)throw Error("No valid nonanonymous staging session was returned.");
 return {token:data.access_token,expiresIn:data.expires_in};
}
