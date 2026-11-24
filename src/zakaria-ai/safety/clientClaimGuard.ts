/** Conservative, local text-pattern defence, not a religious fact checker.
 * Does not change the underlying message or the server's retrieval contract. */
export type ClaimBlock="unretrieved-reference"|"unverified-narration"|"endorsement";
export function normalizeReferenceDigits(text:string):string{
 return text.replace(/[\u0660-\u0669\u06f0-\u06f9]/g,c=>String(c.charCodeAt(0)-(c.charCodeAt(0)<0x06f0?0x0660:0x06f0)));
}
export function explicitClaimBlocks(text:string,allowedReference:string|null):ClaimBlock[]{
 const normalized=normalizeReferenceDigits(text).normalize("NFKC").replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g,"");
 const findings=new Set<ClaimBlock>();
 // Explicit religious prefixes avoid treating ordinary timestamps as verses.
 const explicit=/\b(?:surah|qur['’]?an)\s*(\d{1,5})\s*(?::|[.]|\s+(?:ayah|ayat|verse)\s+)\s*(\d{1,5})(?:\s*[-–—]\s*(\d{1,5}))?(?!\d)/gi;
 for(const m of normalized.matchAll(explicit)){
  const reference=Number(m[1])+":"+Number(m[2]);
  if(reference!==allowedReference||m[3]!==undefined&&Number(m[3])!==Number(m[2]))findings.add("unretrieved-reference");
 }
 // Also detect explicit attributed quotations without a named collection.
 const quotation=/(?:\b(?:the\s+)?prophet(?:\s+muhammad)?(?:\s*\(peace be upon him\))?\s+(?:said|stated|narrated|declared)|\b(?:a|the|this)\s+hadith\s+(?:says|states|reads|narrates))\s*[:,]?\s*["“‘']/i;
 if(quotation.test(normalized))findings.add("unverified-narration");
 // Narrow affirmative institutional approval phrases; not a guarantee of detecting all claims.
 const approval=/\b(?:zakaria\s+ai|this\s+(?:app|service|platform))\s+(?:is|has been)\s+(?:officially\s+)?(?:approved|endorsed|authorised|authorized|certified)\s+by\s+(?:the\s+)?(?:zakaria\s+masjid|masjid\s+committee|mosque\s+committee)\b/i;
 if(approval.test(normalized))findings.add("endorsement");
 return [...findings];
}
export function claimBlockNotice():string{
 return "I cannot safely confirm the religious citation or institutional claim in this draft answer. I have withheld it rather than present it as verified. Zakaria AI is an independent learning prototype; please check original sources or ask a qualified scholar.";
}
