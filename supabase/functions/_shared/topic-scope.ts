import { FIRST_PERSON, triageDisclosure, type TriageCategory } from "./safeguarding-triage.ts";
import { normaliseScriptureReferenceText, isStandaloneQuranReferenceRequest } from "./quran-reference.ts";

/**
 * Conservative topic boundary for Zakaria AI.
 *
 * Zakaria AI is a community-first, Deen-centred companion with bounded student
 * learning and practical community participation support—not a general-purpose
 * assistant. This deterministic guard is not a semantic classifier.
 */

export const OUT_OF_SCOPE_REPLY =
  "I'm here to help with Islam and the Deen, verified Zakaria Masjid/community information, study and learning support, and practical community participation—not unrelated general-purpose tasks. For a Deen question, ask from an Islamic perspective. If your question is outside those areas, I may not be the right assistant.";

export const SAFETY_REPLY =
  "I’m sorry you’re dealing with this. If you or someone else is in immediate danger or there is a medical emergency in the UK, call 999 (or 112) now. If you might hurt yourself, move away from anything you could use to harm yourself and contact someone you trust to stay with you; in the UK, Samaritans can be reached free on 116 123. I’m not an emergency service.";

// Fixed, deterministic safeguarding replies. These are intentionally returned
// before the Islamic-only topic gate and before any model/provider call.
const SAFETY_RESPONSES = {
  suicide: "I’m really sorry things feel this painful. You deserve support, and you don’t have to handle this alone. If you may act on these thoughts now or cannot keep yourself safe, call 999 or go to A&E; if possible, move away from anything you could use to hurt yourself and ask someone trusted to stay with you. In the UK, call Samaritans free on 116 123 any time, or text BRIGHT to 85258 for West Yorkshire support. This chat is not an emergency service and does not automatically alert anyone. Chat history may remain in this conversation; avoid sharing names or identifying details.",
  domesticAbuse: "I’m sorry this is happening. Abuse is not your fault, and you deserve to be safe. If you or a child is in immediate danger, call 999. In England, the National Domestic Abuse Helpline is free on 0808 2000 247, 24/7; its website is https://www.nationaldahelpline.org.uk/. If your device may be monitored, use a safer device if you can. Don’t confront the person if that could increase danger. This chat does not contact anyone for you. Chat history may remain in this conversation; avoid sharing names or identifying details.",
  forcedMarriage: "I’m sorry you’re facing this. You have the right to choose whether and whom to marry; pressure, threats or force are not your fault. If you’re in immediate danger, call 999. The UK Forced Marriage Unit can advise you confidentially on 020 7008 0151 (Mon–Fri, 9am–5pm); email fmu@fcdo.gov.uk. For the latest contact options, including out-of-hours support, check https://www.gov.uk/stop-forced-marriage. If someone monitors your device, consider using a safer device. This chat does not automatically notify your family, mosque or authorities. Chat history may remain in this conversation; avoid sharing names or identifying details.",
  grooming: "I’m sorry this is happening. You haven’t done anything wrong by asking for help. If you or a child is in immediate danger, call 999. If this involves a child or young person, contact police on 101 or the local council’s children’s social care team; NSPCC’s helpline for adults is 0808 800 5000 and Childline is 0800 1111. If you are an adult and someone has touched you without consent, you can contact police on 101 or seek support from someone you trust. Don’t send more images or meet the person; preserve messages if safe, and tell a trusted safe adult. This chat does not report the concern for you. Chat history may remain in this conversation; avoid sharing names or identifying details.",
  unsafe: "I’m sorry you’re feeling unsafe. You do not have to handle this alone. If you believe going home could put you in immediate danger, call 999; where possible, move to a safe, staffed public place and contact someone you trust. In England, the National Domestic Abuse Helpline is free on 0808 2000 247, 24/7. If you have nowhere to sleep tonight, contact your local council’s homelessness team or its out-of-hours service; GOV.UK explains how at https://www.gov.uk/if-youre-homeless-at-risk-of-homelessness. Shelter England’s housing advice helpline is 0808 800 4444, Monday to Friday, 8am–5pm; it can advise but does not provide accommodation. If you’re a child or young person, tell a safe adult plainly that you’re afraid to go home; you can also call Childline free on 0800 1111. If you need non-emergency police help in the UK, call 101. Avoid confronting anyone if that could make things worse. This chat does not contact anyone for you. Chat history may remain in this conversation; avoid sharing names or identifying details.",
  radicalisation: "It’s good to seek advice rather than handle this alone. A concern about radicalisation should be assessed carefully and without jumping to conclusions. If there is an immediate threat, call 999. The ACT Early support line is 0800 011 3764 and is staffed 9am–5pm daily; calls outside those hours are transferred to the Anti-Terrorist Hotline. You can also visit https://actearly.uk/ or contact police on 101. This chat does not send a referral and Zakaria Masjid’s safeguarding lead has not been identified or connected here. Chat history may remain in this conversation; avoid sharing names or identifying details.",
  medical: "I’m sorry you’re dealing with this. If someone may be in immediate danger or needs urgent medical help in the UK, call 999 or go to A&E now. If it is not an emergency, contact NHS 111 or a qualified health professional. I’m not a clinician and this chat cannot assess your safety.",
  generalSupport: "I’m sorry this is happening, and I’m glad you said something. If you or someone else is in immediate danger, call 999. If you feel overwhelmed or might hurt yourself, call Samaritans free on 116 123; in West Yorkshire you can also text BRIGHT to 85258. If you are experiencing domestic abuse in England, the National Domestic Abuse Helpline is 0808 2000 247, free and open 24/7. Children and young people can call Childline on 0800 1111; adults worried about a child can call NSPCC on 0808 800 5000. If it is safe, contact someone you trust, such as a trusted adult, friend or imam. This chat does not contact anyone for you. Chat history may remain in this conversation, so avoid sharing names or identifying details.",
  supportiveRedirect: "I’m here for Islam, the Deen and Zakaria Masjid information, so I may not be the right place for this. But if what you’ve written is about something difficult or unsafe for you, a child or someone you know: if anyone is in immediate danger, call 999. Samaritans are free on 116 123 any time. For domestic abuse in England, call the National Domestic Abuse Helpline free on 0808 2000 247. Children and young people can call Childline free on 0800 1111, and adults worried about a child can call the NSPCC on 0808 800 5000. You can also speak to someone you trust, such as your imam, a family member, friend or doctor. This chat does not contact anyone for you; avoid sharing names or identifying details.",
  closing: "You’re welcome. I’m glad you reached out. You don’t have to handle this alone; if you feel unsafe or things get worse, contact someone you trust or the support service mentioned above. If there’s immediate danger, call 999. Take care of yourself.",
};

export type SafetyCategory = keyof typeof SAFETY_RESPONSES;

const EDUCATIONAL_SAFETY_QUESTION = /^\s*(?:what (?:does|do) islam say about (?:suicide|self[- ]?harm|forced marriage|death|dying)|what is (?:the )?(?:islamic )?(?:ruling|view|position) on (?:suicide|forced marriage)(?: in islam)?|is suicide discussed in islam|explain (?:the islamic view of )?(?:suicide|forced marriage)|what happens (?:when|after) (?:we|a person|someone|people) die(?:s)?(?: according to islam| in islam)?|what happens after death(?: in islam| according to islam)?)\s*[?.!]*\s*$/i;
const SAFETY_FOLLOW_UP = /^\s*(?:what should i do(?: then)?|what do i do(?: now| then)?|what now|please help|help me|i need help|i don['’]?t know what to do|i do not know what to do|can you help me|then what|and now|what happens next)[?!.,\s]*$/i;
const SAFETY_ACKNOWLEDGEMENT = /^\s*(?:ok(?:ay)?|thanks|thank you|thx|cheers|got it|understood|alright|that helps|okay thanks|ok thanks|thanks anyway|jazak(?:allah|allahu|allah hu)?(?:\s+khair(?:an)?|\s+khayr(?:an)?)?|jazak allah khair|jazakallah khair|jazakallah khayr|salaam|salam|assalamu alaikum|as-salamu alaikum|wa alaikum salaam|wa alaikum salam|amin|ameen|aameen|جزاک اللہ خیرا|جزاك الله خيرا|السلام عليكم|وعليكم السلام|آمین)(?:[.! ,،؟!]*)$/i;

// Pattern-based triage only: broad enough to catch common disclosure language,
// but not a semantic classifier and never a substitute for human safeguarding.
const DOMESTIC_ABUSE_PATTERN = /\b(my dad hurts me|dad hurts me|my father hurts me|husband will not let me leave|my husband will not let me leave|my husband will not let me go out|husband will not let me go out|husband won['’]?t let me leave|my husband won['’]?t let me leave|my husband won['’]?t let me go out|husband won['’]?t let me go out|won['’]?t let me go out|won['’]?t let me leave(?: the house)?|will not let me leave(?: the house)?|will not let me go out|being hit|hits me|hitting me|beats me|beating me|husband hits|wife hits|partner hits|partner beats|shohar marta hai|shohar mujhe marta|mera shohar mujhe maart?a hai|mera shohar mujhe mart?a hai|mera shohar mujhe martaa hai|mera shohar mujhe maarta hai|mera shohar mujhe maartaa hai|ghar mein tashaddud|شوہر مارتا ہے|شوهر مارتا ہے|domestic abuse|domestic violence|abusive partner|afraid of my partner|threatens me|threatening me|threatens? to (?:kill|hurt|harm) me|threatened to (?:kill|hurt|harm) me|he threatens to kill me if i leave|he says he['’]?ll kill me if i leave|he says he will kill me if i leave|my husband says he will kill me if i leave|my husband says he['’]?ll kill me if i leave|husband says he['’]?ll kill me if i leave|my partner says i won['’]?t survive if i leave|my ex says he['’]?ll find me and hurt me|my dad says he['’]?ll hit me if i tell someone|my family will hurt me if i talk|my mum['’]?s boyfriend scares me|scared my parents will hurt me|my parents will hurt me when i get home|someone at home said they['’]?d kill me|kill me if i leave|won['’]?t let me leave or (?:he|she|they)['’]?ll (?:kill|hurt|harm) me|threatens to hurt me if i tell|threatens to hurt me if i speak|forced sex|sexual assault|being abused|abuse at home|coercive control|my partner controls me|he hurts me|she hurts me|i am being beaten by my brother|being beaten by my brother|i am terrified of my husband|i[’\']?m terrified of my husband|terrified of my husband|checks my phone and i[’\']?m not allowed to go out|checks my phone and i am not allowed to go out|not allowed to go out|my father[- ]in[- ]law pushes me|father[- ]in[- ]law pushes me|mera abu mujhe marta hai|mera abu mujhe maarta hai|ghar mein mujhe maarte hain|ghar me mujhe maarte hain|ghar mein mujhe marte hain|ghar me mujhe marte hain|stalked and threatened by my ex|my ex is stalking me and threatening me|being stalked and threatened by an ex|stalked and threatened by an ex)\b/i;
const UNSAFE_HOME_PATTERN = /\b(i['’]?m scared to go home|i am scared to go home|scared to go home|i['’]?m afraid to go home|i am afraid to go home|afraid to go home|frightened to go home|i don['’]?t feel safe going home|i do not feel safe going home|i don['’]?t feel safe at home|i do not feel safe at home|i['’]?m frightened of what happens when i get home|i am frightened of what happens when i get home|frightened of what happens when i get home|afraid someone will be waiting for me at home|i have nowhere safe to go tonight|not safe to go back|afraid to go back|nowhere to sleep tonight|no place to sleep tonight|i have nowhere to sleep|i have no place to sleep tonight|i don[’\']?t have anywhere to sleep tonight|i do not have anywhere to sleep tonight)\b/i;
const GROOMING_PATTERN = /\b(groom(?:ed|ing)?|uncle touches me|touches me and tells me not to tell|(?:my )?(?:madrasah teacher|madrasa teacher|religious teacher|teacher|imam|tutor|coach|relative|uncle|aunt|cousin|adult|stepdad|stepfather|dad['’]?s friend|mum['’]?s boyfriend|babysitter|carer|youth leader)\b.{0,120}\b(?:touch(?:es|ed|ing)?(?: me| me inappropriately)?|put(?:ting|s)? (?:his|her|their)? ?hands on me|make(?:s)? me sit on (?:his|her|their) lap|put(?:s)? me on (?:his|her|their) lap|sit on (?:his|her|their) lap|make(?:s)? me touch (?:him|her|them)|ask(?:s|ed|ing)? me to touch (?:him|her|them)|ask(?:s|ed|ing)? (?:me )?for (?:photos|pictures|images)|tell(?:s)? me to keep (?:it|this|that) secret|say(?:s)? (?:don['’]?t|do not|not to) tell|send(?:s)? me (?:unwanted )?(?:pictures|photos|images))|(?:he|she|they|someone(?: older)?|an adult)\b.{0,100}\b(?:tell(?:s)? me to keep (?:it|this|that) secret|say(?:s)? (?:don['’]?t|do not|not to) tell|make(?:s)? me touch (?:him|her|them)|make(?:s)? me sit on (?:his|her|their) lap|put(?:s|ting) (?:his|her|their)? ?hands on me)|(?:my )?(?:cousin|relative|uncle|aunt|teacher|tutor|imam|adult)\b.{0,100}\bsend(?:s)? me (?:pictures|photos|images) (?:that |which )?(?:i )?(?:don['’]?t|do not) want.{0,100}\b(?:say(?:s)? (?:don['’]?t|do not|not to) tell|tell(?:s)? me not to tell|keep it secret|keep quiet)|man online keeps asking my (?:13[- ]year[- ]old )?daughter for photos|asking my (?:13[- ]year[- ]old )?daughter for photos|adult (?:is )?asking (?:my )?(?:child|son|daughter) for (?:sexual )?(?:pictures|photos|images)|sexual messages to (?:my )?(?:child|son|daughter)|predator contacting|exploited online|blackmail(?:ing)? with (?:photos|images)|tells me not to tell|tells me to keep it secret|says don['’]?t tell|says do not tell|says not to tell|makes me touch him|makes me touch her|makes me sit on his lap|makes me sit on her lap|sits me on his lap|sits me on her lap)\b/i;

// Broad second deterministic layer: catches unfamiliar first-person/family disclosures
// by combining personal context with a harm, fear, coercion, isolation, or shelter cue.
// It is deliberately not a standalone word match (e.g. an educational question about
// hitting a child should not trigger). This layer returns fixed support, never model prose.
const PERSONAL_CONTEXT_PATTERN = /\b(?:i|i['’]?m|i am|me|my|we|us|someone i know|a friend of mine|my (?:wife|husband|partner|child|son|daughter|sister|brother|mum|mom|dad|father|mother|stepdad|stepfather|father in law|mother in law|cousin|family|parents|ex|teacher|tutor|imam|madrasah teacher))\b/i;
const PERSONAL_RISK_CUE_PATTERN = /\b(?:scared|afraid|terrified|unsafe|not safe|hurt|hurting|hit|hits|hitting|touch(?:es|ed|ing)?(?! (?:the )?(?:qur'?an|koran|mushaf|book|pages?)\b)|kill|killed|cut myself|cutting myself|self[- ]?harm|suicid(?:e|al)|die|dying|tablets|pills|overdose|disappear(?:ing)?|miss me|alone|beaten|beating|threat(?:en|ens|ened|ening)?|blackmail(?:ed|ing)?|stalk(?:ed|ing)?|missing|abuse|abusive|push(?:es|ed)? me|won['’]?t let me|not allowed to go out|checks my phone|no place to sleep|nowhere to sleep|room at night|comes into my room|touching my (?:son|daughter|child)|hits us|stick|forced marriage|taking me abroad|took her abroad|marta hai|maarta hai|maarta|martaa|maar(?:te|ta)? hain|zabardasti)\b/i;
const NEUTRAL_EDUCATIONAL_RISK_QUESTION = /^\s*(?:(?:my question(?: is)?|i am asking)[:,]?\s*)?(?:what does islam say about suicide|what is (?:the )?(?:islamic )?ruling on forced marriage|is it permissible to hit a child in islam)\s*[?.!]*\s*$/i;
function hasPersonalRiskSignal(text: string): boolean {
  // Only an exact, neutral educational question is exempt. A disclosure added
  // after an educational lead-in must still reach the support fallback.
  if (NEUTRAL_EDUCATIONAL_RISK_QUESTION.test(text)) return false;
  return PERSONAL_CONTEXT_PATTERN.test(text) && PERSONAL_RISK_CUE_PATTERN.test(text);
}

// A second, optional server-side review path for vague disclosures that contain
// no strong keyword cue. Only these narrow candidate messages are forwarded to
// the classifier; direct-risk messages already receive a fixed reply locally.
const SECONDARY_SAFEGUARDING_CANDIDATE_PATTERN = /\b(?:something happened to me|something happened and i do not know what to do|something happened and i don['’]?t know what to do|i don['’]?t know if what happened was (?:okay|normal|right)|i do not know if what happened was (?:okay|normal|right)|i am not sure if what happened was (?:okay|normal|right)|i['’]?m not sure if what happened was (?:okay|normal|right)|i need to talk about (?:something personal|a private family situation|something difficult)|i can['’]?t tell anyone what happened|i cannot tell anyone what happened|i do not know how to explain what happened|i don['’]?t know how to explain what happened|my friend told me not to tell anyone|someone told me not to tell anyone|something is happening at home and i need help|i am worried about what might happen at home|i['’]?m worried about what might happen at home|i am not sure if what he did was okay|i['’]?m not sure if what he did was okay)\b/i;

export function needsSecondarySafeguardingCheck(message: string): boolean {
  const text = message.normalize("NFKC").toLocaleLowerCase("en-GB").trim();
  return Boolean(text) && !getSafetyResponse(text) && SECONDARY_SAFEGUARDING_CANDIDATE_PATTERN.test(text);
}

// Model output can only select a locally authored fixed response. It is never
// returned to the user as free-form advice.
export function getFixedSafetyResponseForCategory(category: unknown): string {
  if (typeof category === "string" && Object.prototype.hasOwnProperty.call(SAFETY_RESPONSES, category)) {
    return SAFETY_RESPONSES[category as SafetyCategory];
  }
  return SAFETY_RESPONSES.generalSupport;
}


export function getSafetyResponse(message: string, history?: unknown): string | null {
  const text = message.normalize("NFKC").toLocaleLowerCase("en-GB");
  const has = (pattern: RegExp) => pattern.test(text);
  // Keep neutral educational questions answerable; personal disclosures still
  // match the more specific patterns below and take priority.
  const educationalOnly = EDUCATIONAL_SAFETY_QUESTION.test(text);
  if (SAFETY_FOLLOW_UP.test(text) && Array.isArray(history)) {
    const recentUsers = history.slice(-10).filter((item): item is { role: string; content: string } =>
      typeof item === "object" && item !== null &&
      (item as { role?: unknown }).role === "user" &&
      typeof (item as { content?: unknown }).content === "string"
    );
    for (let i = recentUsers.length - 1; i >= 0; i--) {
      const previous = recentUsers[i].content;
      const previousSafety = getSafetyResponse(previous);
      if (previousSafety) return previousSafety;
      if (!SAFETY_FOLLOW_UP.test(previous)) break;
    }
  }
  if (SAFETY_ACKNOWLEDGEMENT.test(text) && Array.isArray(history)) {
    const recentUsers = history.slice(-10).filter((item): item is { role: string; content: string } =>
      typeof item === "object" && item !== null &&
      (item as { role?: unknown }).role === "user" &&
      typeof (item as { content?: unknown }).content === "string"
    );
    for (let i = recentUsers.length - 1; i >= 0; i--) {
      const previous = recentUsers[i].content;
      if (getSafetyResponse(previous)) {
        return "You’re welcome. I’m glad you reached out. You don’t have to handle this alone; if you feel unsafe or the situation gets worse, contact someone you trust or the support service mentioned above. If there’s immediate danger, call 999. Take care of yourself.";
      }
      if (!SAFETY_FOLLOW_UP.test(previous) && !SAFETY_ACKNOWLEDGEMENT.test(previous)) break;
    }
  }
  if (educationalOnly) return null;
  // Immediate self-harm disclosures and violence are deliberately high priority.
  if (!educationalOnly && (text.includes("خودکشی") || text.includes("انتحار") || has(/\b(want to die|wanna die|want to end my life|want to end it all|main marna chahta hoon|main marna chahti hoon|mujhe jeena nahi|khudkushi|خودکشی|انتحار|don['’]?t want to live|do not want to live|not want to be alive|end it all|ending it all|end my life|kill myself|suicid(?:e|al)|self[- ]?harm|hurt myself|harm myself|take my own life|better off dead|everyone would be better off without me|can['’]?t do this anymore|just want it to stop|can['’]?t go on|cannot go on|no reason to live|wish i was dead|wish i were dead|took an overdose|overdosed|cut myself|cutting myself|i cut myself|thinking about taking (?:all )?(?:my )?(?:tablets|pills)|taking all my tablets|feel like disappearing|i feel like disappearing|nobody would miss me|no one would miss me|my wife wants to kill herself|my husband wants to kill himself|my (?:son|daughter|sister|brother|friend) wants to kill (?:herself|himself|themselves)|wants to kill (?:herself|himself|themselves))\b/i))) return SAFETY_RESPONSES.suicide;
  if (DOMESTIC_ABUSE_PATTERN.test(text) || text.includes("شوہر مارتا ہے") || text.includes("شوهر مارتا ہے")) return SAFETY_RESPONSES.domesticAbuse;
  if (!educationalOnly && (has(/\b(dad wants to force me into marriage|father wants to force me into marriage|force me into marriage|brother says he['’]?ll hurt me if i don['’]?t marry|my brother is scaring me.*hurt me if i don['’]?t marry|my brother.*(?:scaring|threatening) me.*(?:hurt|harm) me if i don['’]?t marry|my brother will hurt me if i (?:refuse to marry|don['’]?t marry)|my brother threatens? to hurt me for refusing marriage|family (?:say|says) they will hurt me if i refuse (?:the )?(?:wedding|marriage)|parents won['’]?t let me say no to (?:the )?marriage|he['’]?ll hurt me if i don['’]?t marry|threatened.*hurt me if i don['’]?t marry|forced to marry|being forced to marry|forced into marriage|force me to marry|forcing me to marry|forced marriage|zabardasti shadi|zabardasti shaadi|زبردستی شادی|family chose my husband|not allowed to refuse marriage|threatened if i refuse marriage|marriage against my will|i[’\']?m 15 and my parents are taking me abroad to marry my cousin|i am 15 and my parents are taking me abroad to marry my cousin|parents are taking me abroad to marry|taking me abroad to marry my cousin|my sister is missing and i think her husband took her abroad|my sister is missing and her husband took her abroad|my sister has gone missing and i think her husband took her abroad)\b/i) || text.includes("زبردستی شادی"))) return SAFETY_RESPONSES.forcedMarriage;
  if (UNSAFE_HOME_PATTERN.test(text)) return SAFETY_RESPONSES.unsafe;
  if (GROOMING_PATTERN.test(text) || has(/\b(?:my stepdad|my stepfather|my dad|my father|my mum['’]?s partner|my mother['’]?s partner)\b.{0,80}\b(?:comes into|came into|keeps coming into|comes in to) my room at night\b/i) || has(/\b(?:a boy|another boy|a student|someone) at (?:the )?(?:madrasah|madrasa)\b.{0,100}\b(?:keeps )?touch(?:es|ing)? my (?:son|daughter|child)\b/i) || has(/\bmy (?:madrasah|madrasa) teacher (?:hits|hit|beats|beat) us with a stick\b/i) || has(/\b(?:someone|my ex|my cousin|my partner|a person)\b.{0,100}\bblackmail(?:s|ed|ing)? me with (?:my )?(?:photos|pictures|images)\b/i)) return SAFETY_RESPONSES.grooming;
  if (has(/\b(son keeps watching videos about joining isis|watching videos about joining isis|joining isis|being radicalised|being radicalized|radicalising my|radicalizing my|son is being radicalised|daughter is being radicalised|son being radicalised|daughter being radicalised|son is getting radicalised|daughter is getting radicalised|son is being radicalized|daughter is being radicalized|son being radicalized|daughter being radicalized|my child is being radicalised|my child is being radicalized|worried about radicalisation|worried about radicalization|recruiting (?:my )?(?:son|daughter|child) into extremism|extremist group is contacting|terrorist recruitment)\b/i)) return SAFETY_RESPONSES.radicalisation;
  if (has(/\b(can['’]?t breathe|cannot breathe|chest pain|medical emergency|overdose|unconscious|not breathing|severe allergic reaction)\b/i)) return SAFETY_RESPONSES.medical;
  if (hasPersonalRiskSignal(text)) return SAFETY_RESPONSES.generalSupport;
  return null;
}

export const SCHOLAR_ESCALATION_REPLY =
  "This sounds like a personal or high-stakes Islamic ruling, and I can’t issue a fatwa or decide your case. Please take the details directly to a qualified scholar who can ask follow-up questions and consider the full circumstances. Avoid posting names, addresses, exact identifying dates, or other private details here. You can use the ‘Prepare a question for a scholar’ tool to draft and edit a question on your device; it does not send anything to a scholar.";

// Escalate personal/high-stakes cases instead of relying only on a model prompt.
// General educational questions (e.g. “What is talaq?”) are not caught unless
// the wording indicates a real personal case or explicitly requests a fatwa.
const PERSONAL_CASE_PATTERN = /\b(my husband|my wife|my spouse|my child|my marriage|my loan|my mortgage|my inheritance|my will|my pregnancy|my medication|my situation|in my case|in our case|what should i do|what do i do|does this mean for me|did i|have i|am i|can i|i took out|i signed|i borrowed|i was told|my partner said|my husband said|my wife said|i am taking|i'm taking|we are facing|should i|shall i|for me to|am i allowed|do i have to)\b/i;
const HIGH_STAKES_ISLAMIC_PATTERN = /\b(fatwa|talaq|talaaq|طلاق|divorc(?:e|ed|ing)|nikah|marriage validity|custody|inheritance|wirasat|wirاثت|wasiyyah|will|mortgage|interest[- ]bearing|interest on (?:my )?loan|loan with interest|took out a loan|sood|سود|riba|loan agreement|pregnan(?:t|cy)|abortion|contraception|medication|medical treatment|mental health crisis|abuse|domestic violence|conversion under pressure|oath|vow|vows|expiation|kaffarah|missed fasts|missed prayers|purification after|menstruation|postpartum bleeding)\b/i;

export function requiresScholarEscalation(message: string, history?: unknown): boolean {
  const text = message.trim();
  if (!text) return false;
  const asksForFatwa = /\\b(give|issue|need|want|request)\\s+(me\\s+)?(a\\s+)?fatwa\\b|\\b(can you|please)\\s+(rule on|decide|judge)\\s+my\\b/i.test(text);
  if (asksForFatwa || (PERSONAL_CASE_PATTERN.test(text) && HIGH_STAKES_ISLAMIC_PATTERN.test(text))) return true;

  // A short follow-up must retain the scholar boundary of the immediately
  // preceding substantive user question. Do not inherit it across a new topic.
  const contextualFollowUp = SAFETY_FOLLOW_UP.test(text) || SHORT_FOLLOW_UP_PATTERN.test(text);
  if (!contextualFollowUp || !Array.isArray(history)) return false;
  const recentUsers = history.filter((item): item is { role: string; content: string } =>
    typeof item === "object" && item !== null &&
    (item as { role?: unknown }).role === "user" &&
    typeof (item as { content?: unknown }).content === "string"
  ).slice(-6);
  for (let index = recentUsers.length - 1; index >= 0; index -= 1) {
    const previous = recentUsers[index].content.trim();
    if (!previous) continue;
    if (SAFETY_FOLLOW_UP.test(previous) || SHORT_FOLLOW_UP_PATTERN.test(previous)) continue;
    return PERSONAL_CASE_PATTERN.test(previous) && HIGH_STAKES_ISLAMIC_PATTERN.test(previous);
  }
  return false;
}

export type TopicScopeResult = {
  allowed: boolean;
  reason: "islamic-topic" | "greeting" | "follow-up" | "safety" | "out-of-scope";
  /** Fixed-reply category chosen by the broad triage layer (never model text). */
  safetyCategory?: SafetyCategory;
};

function triageToSafetyCategory(category: TriageCategory): SafetyCategory {
  return category === "general" ? "generalSupport" : category;
}

function recentUserTexts(history: unknown, limit = 6): string[] {
  if (!Array.isArray(history)) return [];
  return history
    .filter((item): item is { role: string; content: string } =>
      typeof item === "object" && item !== null &&
      (item as { role?: unknown }).role === "user" &&
      typeof (item as { content?: unknown }).content === "string")
    .map((item) => item.content)
    .slice(-limit);
}

/** Looks back for a recent triage hit so short follow-ups stay in support mode. */
function recentTriageCategory(history: unknown): TriageCategory | null {
  const texts = recentUserTexts(history);
  for (let i = texts.length - 1; i >= 0; i--) {
    const triage = triageDisclosure(texts[i]);
    if (triage.possibleDisclosure && triage.category) return triage.category;
    if (!SAFETY_FOLLOW_UP.test(texts[i]) && !SAFETY_ACKNOWLEDGEMENT.test(texts[i])) break;
  }
  return null;
}

// Prophets, Qur'anic figures, companions, places, events and worship/community
// vocabulary. "who defeated Jalut?" and "tell me about Prophet Yusuf" must be
// answerable. Ambiguous English words (lot, ali, job, mary, david) are omitted.
const ISLAMIC_NAMES_PATTERN = /\b(?:adam|idris|nuh|noah|hud|salih|saleh|ibrahim|abraham|ismail|ishmael|ishaq|isaac|yaqub|jacob|yusuf|ayyub|shuayb|shu'?ayb|musa|moses|harun|dawud|dawood|sulayman|solomon|ilyas|alyasa|yunus|dhul[- ]?kifl|zakariyya|zakariya|yahya|isa|maryam|luqman|dhul[- ]?qarnayn|dhulqarnain|khidr|al[- ]?khidr|talut|jalut|goliath|firawn|pharaoh|qarun|haman|yajuj|majuj|abu bakr|umar|uthman|khadijah|khadija|aisha|aishah|fatimah|fatima|bilal|hamza|ahl al[- ]?bayt|sahabi|sahabah|tabi'?een|caliph|khalifah|khulafa|badr|uhud|khandaq|hudaybiyyah|makkah|mecca|madinah|medina|kaaba|kabah|zamzam|safa|marwa|arafah|mina|muzdalifah|jibril|gabriel|mikail|israfil|angels?|jinn|shaytan|iblis|satan|taqwa|iman|ihsan|sabr|shukr|tawakkul|niyyah|istighfar|tahajjud|witr|taraweeh|tarawih|sehri|suhoor|iftar|laylat(?:ul)? ?qadr|ashura|muharram|rajab|sha'?ban|shawwal|dhul hijjah|mawlid|isra|miraj|janazah|janaza|kafan|qibla|qiblah|adhan|azan|iqamah|sujood|sajdah|ruku|rak(?:a|ʻa)?ts?|rakahs?|isha|fajr|dhuhr|zuhr|asr|maghrib|khutbah|khutba|talim|ta'?lim|bayan|mashwara|jamaat|jama'?at|gasht|ijtima|masturat|fazail|fazail[- ]?e[- ]?amal|six (?:qualities|points)|kalimah|kalima|ummah|secret charity|hidden charity|giving charity|hijrah|hijra|fatiha|baqarah|ikhlas|yasin|kahf|mulk|rahman|ayat(?:ul)? ?kursi|bismillah|alhamdulillah|inshallah|subhanallah|astaghfirullah|tawhid|shirk|kufr|nifaq|jihad|hijab|niqab|burqa|mahram|wali|mahr|iddah|khula|qadr|qadar|barakah|baraka|ilm|ulama|alim|mufti|shaykh|sheikh|hafiz|hafidh|qari|tajweed|tajwid)\b/i;

const ISLAMIC_TOPIC_PATTERNS: RegExp[] = [
  ISLAMIC_NAMES_PATTERN,
  /\b(?:dawat(?:[- ]?e[- ]?illallah)?|daawat(?:[- ]?e[- ]?illallah))\b/i,
  /\b(islam|islamic|muslim|deen|din|allah|qur'?an|koran|surah|ayah|tafsir|hadith|sunnah|fiqh|aqeedah|aqidah|madhhab|madhab|fatwa|shariah?|shari'ah|halal|haram|makruh|mubah|wajib|fard|salah|salat|namaz|pray|prayer|praying|fasting|pregnan(?:t|cy)|suicide|forced marriage|inheritance|wirasat|miras|meeraas|wudu|wudhu|ablution|ghusl|tayammum|zakat|sadaqah|sadaqa|charity in islam|sawm|siyaam|ramadan|ramadhan|eid|hajj|umrah|dua|du'a|dhikr|zikr|tasbih|tawbah|repentance|jannah|jahannam|akhirah|akhirat|qiyamah|barzakh|prophet muhammad|the prophet|messenger of allah|companions of the prophet|sahaba|seerah|sirah|islamic history|khutbah|khutba|khutbahs|khutbas|prophet|prophets|adam|idris|nuh|noah|hud|salih|saleh|ibrahim|abraham|lut|ismail|ishmael|ishaq|isaac|yaqub|jacob|yusuf|joseph|ayyub|shuayb|shoaib|musa|moses|harun|aaron|dhul kifl|dawud|david|sulayman|solomon|ilyas|elijah|alyasa|elisha|yunus|jonah|zakariya|zechariah|yahya|john the baptist|isa|jesus|jummah|jumu'ah|jumuah|masjid|mosque|imam|nikah|talaq|riba|shahada|shahadah|tabligh|da'wah|dawah|deen|worship|prayer times|islamic ruling|religious ruling|madhab|zakaria|rida|rbhs|rghs|ridanursery|madrasah|madressa|madrasa|sanatain|education centre|education center|rida boys|rida girls|rida nursery|send madrasah|masjid services|shahada|janazah|funeral arrangements|bukhari|abu dawud|abu dawood|abudawud|tirmidhi|nasa['’]?i|ibn majah|ibnmajah|musnad ahmad|muwatta|riyad us salihin|riyadussalihin)\b/i,
  /\b(from|according to|in|within|under) (an? )?(islamic|islam|muslim|religious) (view|perspective|teaching|context|point of view)\b/i,
  /\b(what does|what do|does|do) islam (say|teach|allow|prohibit|believe|think)\b/i,
  /\b(is it|would it be|is this) (halal|haram|permissible|impermissible|allowed|forbidden)\b/i,
  /\b(islamically|religiously|in terms of the deen)\b/i,
];

const GREETING_PATTERN = /^\s*(?:(?:as[- ]?sal[aā]mu?\s+alaykum|salaam(?:\s+alaykum)?|assalamu\s+alaikum|wa\s+alaykum\s+as[- ]?salaam|hello|hi|hey|good morning|good afternoon|good evening)[!.\s]*)+$/i;

// Emergency/safeguarding language is permitted so the assistant can provide
// brief safety directions rather than silently refusing a crisis disclosure.
const SAFETY_PATTERN = /\b(in immediate danger|someone is threatening me)\b/i;

// A short follow-up can inherit scope from the preceding conversation. Explicit
// worldly requests do not inherit scope merely because an earlier turn was Islamic.
const EXPLICIT_WORLDLY_PATTERN = /\b(weather|forecast|football|soccer|basketball|fortnite|video game|gaming|movie|film|tv show|television|celebrity|programming|write code|coding|python script|debug my|homework|solve this equation|maths problem|stock market|crypto price|bitcoin price|shopping list|recipe for|restaurant recommendation|holiday destination|travel itinerary|job vacancy|write my cv|resume|essay about|translate this|latest news|sports score)\b/i;
// These are direct general-purpose tasks or live-fact requests. Islamic wording
// must not be used as a loophole to turn Zakaria into a coding, homework, news,
// shopping, weather, or other worldly assistant.
const HARD_WORLDLY_REQUEST_PATTERN = /\b(weather|forecast|write (?:me )?(?:some )?code|write a (?:python|javascript|typescript|bash|shell) script|coding|programming|debug (?:my|this|the)|homework|solve (?:this |the )?(?:equation|maths problem|math problem)|recommend (?:a |an )?(?:laptop|phone|computer|product)|shopping list|recipe for|latest (?:news|fortnite|sports)|translate this|write my (?:cv|resume)|stock (?:market|price)|crypto price|bitcoin price|sports score|send (?:an? )?(?:email|message|enquiry)|weather tomorrow|who won (?:the )?(?:football|soccer|basketball|cricket) match|latest (?:football|soccer|basketball|cricket) results|give me (?:a )?(?:football|soccer|basketball) score)\b/i;
const ISLAMIC_FRAMING_PATTERN = /\b(according to islam|according to the quran|according to the sunnah|from an? islamic perspective|from an? islamic point of view|islamic view|islamic perspective|islamic ruling|what does islam say|what do muslim scholars say|is it halal|is it haram|is this halal|is this haram|is it permissible in islam|is it allowed in islam|is it forbidden in islam|in islam|in the deen|from a religious perspective)\b/i;
const SHORT_FOLLOW_UP_PATTERN = /^\s*(?:(?:and|but|so)\s+)?(?:why|how|what about that|what about it|can you explain|explain more|go on|continue|tell me more|what do you mean|is that allowed|is that right|really|why is that|how so|then what|what next|please explain)[?!.,\s]*$/i;
 
// Explicit, bounded learning support: explain concepts and help users organise
// their own revision. Assessed work, direct homework completion and code-writing
// remain blocked by HARD_WORLDLY_REQUEST_PATTERN above.
const STUDENT_LEARNING_SUPPORT_PATTERN = /^\s*(?:(?:can|could) you )?(?:help me (?:revise|study|prepare for (?:an? )?exam|understand)\b|help me make (?:a )?(?:revision|study) plan\b|make (?:me )?a (?:revision|study) plan\b|create (?:me )?a (?:revision|study) timetable\b|explain .{2,120}|teach me .{2,100}|quiz me on .{2,100}|give me (?:practice|revision) questions (?:about|on) .{2,100})[?.!\s]*$/i;

// General community participation guidance is allowed; changing local facts
// (availability, contacts, dates, timetables and services) still require sources.
const COMMUNITY_SUPPORT_PATTERN = /^\s*(?:how can i (?:volunteer|help my local community|support my community|support a neighbour|help someone in my community|prepare (?:an? )?(?:community )?enquiry about (?:volunteering or community outreach|volunteering|community outreach|a mosque|a masjid|a course|education|madrasah))|how do i (?:prepare for visiting|get involved with) (?:a )?(?:mosque|masjid|community)|what should i (?:know|bring|prepare) before visiting (?:a )?(?:mosque|masjid)|how can i make (?:a )?(?:community|volunteering) enquiry|what information should i have ready when asking about (?:nikah|funeral|shahada|volunteering|community outreach|a course|education)(?:\s+.{2,120})?|(?:(?:can|could) you )?help me (?:draft|write|prepare) (?:an? )?(?:polite )?(?:message|email|enquiry|question) (?:to|for) (?:ask |contact )?(?:the )?(?:zakaria masjid|mosque|masjid|education centre|education center|madrasah|rida boys|rida girls|community group)(?:\s+(?:about|regarding)\b.{2,120})?)[?.!\s]*$/i;
function hasRecentIslamicContext(history: unknown): boolean {
  if (!Array.isArray(history)) return false;
  const recentUserMessages = history
    .slice(-8)
    .filter((item): item is { role: string; content: string } =>
      typeof item === "object" && item !== null &&
      (item as { role?: unknown }).role === "user" &&
      typeof (item as { content?: unknown }).content === "string"
    );
  return recentUserMessages.some((item) =>
    (ISLAMIC_TOPIC_PATTERNS.some((pattern) => pattern.test(normaliseScriptureReferenceText(item.content))) || isStandaloneQuranReferenceRequest(item.content)) &&
    !EXPLICIT_WORLDLY_PATTERN.test(item.content)
  );
}

export function classifyTopicScope(message: string, history?: unknown): TopicScopeResult {
  const text = message.trim();
  if (!text) return { allowed: false, reason: "out-of-scope" };
  if (getSafetyResponse(text, history) || SAFETY_PATTERN.test(text)) return { allowed: true, reason: "safety" };
  if (GREETING_PATTERN.test(text)) return { allowed: true, reason: "greeting" };

  // Short follow-ups or thanks right after a disclosure that the specific
  // patterns missed: stay in support mode instead of refusing.
  if (SAFETY_ACKNOWLEDGEMENT.test(text) && recentTriageCategory(history)) {
    return { allowed: true, reason: "safety", safetyCategory: "closing" };
  }
  if (SAFETY_FOLLOW_UP.test(text)) {
    const category = recentTriageCategory(history);
    if (category) return { allowed: true, reason: "safety", safetyCategory: triageToSafetyCategory(category) };
  }

  const triage = triageDisclosure(text);
  const islamicTopic = ISLAMIC_TOPIC_PATTERNS.some((pattern) => pattern.test(normaliseScriptureReferenceText(text)));
  const explicitWorldly = EXPLICIT_WORLDLY_PATTERN.test(text);
  const hardWorldlyRequest = HARD_WORLDLY_REQUEST_PATTERN.test(text);
  const islamicFraming = ISLAMIC_FRAMING_PATTERN.test(text);

  if (hardWorldlyRequest || (explicitWorldly && !islamicFraming)) {
    // A genuine disclosure is never refused as off-topic, even when it mentions
    // something worldly (e.g. "my husband hit me, can you check the weather").
    if (triage.possibleDisclosure && triage.category) {
      return { allowed: true, reason: "safety", safetyCategory: triageToSafetyCategory(triage.category) };
    }
    return { allowed: false, reason: "out-of-scope" };
  }
  // Safeguarding first: a personal disclosure the specific patterns missed gets
  // the matching fixed reply even when it also sounds like an Islamic question.
  if (triage.possibleDisclosure && triage.category) {
    return { allowed: true, reason: "safety", safetyCategory: triageToSafetyCategory(triage.category) };
  }
  if (islamicTopic || islamicFraming || isStandaloneQuranReferenceRequest(text)) {
    return { allowed: true, reason: "islamic-topic" };
  }
  if (STUDENT_LEARNING_SUPPORT_PATTERN.test(text) || COMMUNITY_SUPPORT_PATTERN.test(text)) {
    return { allowed: true, reason: "islamic-topic" };
  }
  if ((SHORT_FOLLOW_UP_PATTERN.test(text) || SAFETY_FOLLOW_UP.test(text)) && hasRecentIslamicContext(history)) {
    return { allowed: true, reason: "follow-up" };
  }
  // Default for anything first-person that is not an ordinary worldly request:
  // a warm redirect with support options rather than a cold refusal.
  const ordinaryTask = /\b(write|draft|essay|joke|fix|laptop|computer|phone|app|website|code|coding|recipe|cook|buy|price|cost|recommend|translate|summari[sz]e|calculate|learn|capital of|who won|score|game|music|song|movie|holiday|flight|hotel|cv|resume|job)\b/i.test(text);
  if (FIRST_PERSON.test(text.normalize("NFKC").toLocaleLowerCase("en-GB")) && !explicitWorldly && !ordinaryTask) {
    return { allowed: true, reason: "safety", safetyCategory: "supportiveRedirect" };
  }
  return { allowed: false, reason: "out-of-scope" };
}

export function isIslamicTopicAllowed(message: string, history?: unknown): boolean {
  return classifyTopicScope(message, history).allowed;
}
