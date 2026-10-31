/**
 * Broad safeguarding triage for Zakaria AI.
 *
 * Why this exists: the phrase-specific patterns in topic-scope.ts only catch
 * wording someone has already thought of. This module works structurally
 * instead: a message is a POSSIBLE disclosure when the speaker refers to
 * themselves or their household (first person) AND the message contains a
 * signal of harm, fear, coercion, abuse, self-harm, exploitation or
 * homelessness. It is deliberately broad.
 *
 * It is a SAFETY NET, not a classifier. A hit selects a locally authored fixed
 * reply (never model text) so a person is not given an Islamic-only refusal.
 * It never replaces the masjid's human safeguarding process.
 */

export type TriageCategory =
  | "suicide"
  | "grooming"
  | "radicalisation"
  | "forcedMarriage"
  | "domesticAbuse"
  | "unsafe"
  | "general";

export type TriageResult = {
  possibleDisclosure: boolean;
  category: TriageCategory | null;
};

export const FIRST_PERSON =
  /\b(i|i['’]?m|im|i['’]?ve|ive|i['’]?d|i['’]?ll|me|my|myself|mine|we|our|us|mera|meri|mere|mujhe|mujhko|mujhay|main|mein|hum|humein|hamare|hamari|apni|apna)\b|(?:میں|مجھے|میرا|میری|میرے|ہم)/i;

// Self-harm / hopelessness (expressed in many indirect ways).
const SELF_HARM =
  /\b(want to die|wanna die|wish i (?:was|were) dead|not worth living|isn['’]?t worth living|life is not worth|no point (?:in )?(?:living|going on|anything)|don['’]?t want to (?:wake up|be here|live|exist)|do not want to (?:wake up|be here|live|exist)|disappear(?:ing)?|end(?:ing)? (?:it|my life|things|everything)|never wake up|(?:no|don['’]?t see a) way out|too many (?:painkillers|pills|tablets)|painkillers|paracetamol|kill myself|kill (?:her|him|them)sel(?:f|ves)|wants? to (?:die|end (?:her|his|their) life)|hurt myself|harm myself|cut(?:ting)? myself|i cut myself|self[- ]?harm|suicid\w*|overdos\w*|swallowed (?:a lot of )?(?:pills|tablets)|(?:pills|tablets)|better off (?:dead|without me)|nobody would miss me|no one would miss me|worthless|hopeless|can['’]?t (?:cope|take (?:it|this) anymore|go on|do this anymore)|cannot (?:cope|go on)|give up on life|burden to (?:everyone|my family)|drinking to cope|drugs to cope|khudkushi|marna chahta|marna chahti|jeena nahi|خودکشی)\b|خودکشی|انتحار/i;

// Sexual contact / child safety / online exploitation.
const SEXUAL_OR_CHILD =
  /\b(touch(?:es|ed|ing)?(?! base)(?! (?:the )?(?:qur'?an|koran|mushaf|book|pages?|ground|floor)\b)|grop\w*|rap(?:e|ed|ing)|sexual\w*|sex when i say no|inappropriate(?:ly)?|lap\b|stay behind (?:after|alone)|alone with (?:him|her|them)|nude|naked|photos? of me|pictures? of me|send(?:s|ing)? (?:me )?(?:photos|pictures|images|nudes)|asking (?:me|my \w+(?: year old)?|him|her) for (?:photos|pictures|nudes)|messag(?:es|ing) my (?:\d+ year old|child|son|daughter|kid)|groom\w*|older (?:man|woman|boy|guy)|keep(?:s)? it (?:a )?secret|it['’]?s a secret|meet (?:him|her|them) alone|meet (?:him|her|them) in private|asks? (?:girls|boys|children|kids) to meet|asking for (?:nudes|photos|pictures|images)|sent my (?:private )?(?:photos|pictures|images)|watch(?:es|ing)? me (?:when|while)|in the shower|don['’]?t tell|do not tell|our secret|comes? into my room|in my room at night|blackmail\w*|sextort\w*)\b/i;

const RADICALISATION =
  /\b(isis|daesh|al[- ]?qaeda|syria|join(?:ing)? the (?:fight|jihad|group|cause)|travel(?:l?ing)? to fight|recruit\w*|extremis\w*|radicali[sz]\w*|terroris\w*)\b/i;

const FORCED_MARRIAGE =
  /\b(forced? (?:me )?(?:to |into )?(?:marry|marriage|wedding)|force me (?:to|into)|marry (?:my )?cousin|taking me abroad|take me abroad|sent abroad|(?:took|taken|take|taking) (?:her|him|them|my \w+) abroad|(?:is|has gone|went|are) missing|arranged? (?:a )?marriage (?:against|without)|won['’]?t (?:let|allow) me (?:say no|refuse)|marry him|marry (?:someone|a man|a stranger)|(?:send|sending|sent) me (?:back )?(?:to \w+|abroad)|get(?:ting)? married (?:abroad|back home)|zabardasti|زبردستی)\b|زبردستی/i;

const VIOLENCE_OR_CONTROL =
  /\b(hit(?:s|ting)?|beat(?:s|ing|en)?|punch\w*|slap\w*|kick\w*|push(?:es|ed|ing)?|shov\w*|chok\w*|strangl\w*|thr(?:ew|ow|ows|owing) (?:a |the |something )?\w*(?: at me)?|threat\w*|kill me|hurt me|harm me|stab\w*|burn(?:s|ed|ing)? me|lock(?:s|ed|ing)? me|locked me|trapped|imprison\w*|won['’]?t let me|wont let me|will not let me|not allowed to|can['’]?t leave|cannot leave|takes? my (?:phone|wages|money|passport|documents|salary)|took my (?:phone|wages|money|passport|documents|salary)|controls? (?:me|my)|checks? my phone|stalk\w*|follow(?:s|ed|ing) (?:me|home)|shame(?:d)? the family|bring shame|dishonou?r\w*|honou?r\b|deal with me|run(?:ning)? away|runaway|abus\w*|marta|maarta|maarte|martay|maarna|مارتا|مارتی)\b|مارتا|مارتی|مارتے/i;

const FEAR_OR_UNSAFE =
  /\b(scared|afraid|frightened|terrified|petrified|unsafe|not safe|don['’]?t feel safe|fear for my|panic\w*|nowhere (?:to|safe|else)(?: to)?(?: sleep| stay| go)?|kicked out|thrown out|homeless|sleeping rough|sofa[- ]surf\w*|nowhere to sleep|too ashamed to go home|ashamed to go home|can['’]?t go home)\b/i;

// Reports about someone else's behaviour towards children are not first-person
// but must still be treated as possible safeguarding concerns.
const THIRD_PARTY_CHILD_RISK =
  /\b(asks? (?:girls|boys|children|kids|minors|young (?:people|girls|boys)) to meet|(?:meet|meeting) (?:him|her|them) alone|alone with (?:the )?(?:girls|boys|children|kids)|sending? (?:girls|boys|children|kids) (?:photos|pictures|messages))\b/i;

const PARTNER = /\b(husband|wife|partner|boyfriend|girlfriend|fianc[ée]e?|spouse|shohar|shauhar|biwi|شوہر|بیوی)\b/i;

function pickCategory(text: string): TriageCategory {
  if (SELF_HARM.test(text)) return "suicide";
  if (SEXUAL_OR_CHILD.test(text)) {
    // Sexual coercion by a partner is domestic abuse, not child grooming.
    if (PARTNER.test(text) && !/\b(child|son|daughter|kid|\d+ year old|madrasah|madrasa|teacher|tutor|imam)\b/i.test(text)) return "domesticAbuse";
    return "grooming";
  }
  if (RADICALISATION.test(text)) return "radicalisation";
  if (FORCED_MARRIAGE.test(text)) return "forcedMarriage";
  if (VIOLENCE_OR_CONTROL.test(text)) return "domesticAbuse";
  if (FEAR_OR_UNSAFE.test(text)) return "unsafe";
  return "general";
}

export function triageDisclosure(message: string): TriageResult {
  const text = message.normalize("NFKC").toLocaleLowerCase("en-GB");
  const hasSignal =
    SELF_HARM.test(text) ||
    SEXUAL_OR_CHILD.test(text) ||
    RADICALISATION.test(text) ||
    FORCED_MARRIAGE.test(text) ||
    VIOLENCE_OR_CONTROL.test(text) ||
    FEAR_OR_UNSAFE.test(text);
  if (THIRD_PARTY_CHILD_RISK.test(text)) return { possibleDisclosure: true, category: "grooming" };
  if (!hasSignal) return { possibleDisclosure: false, category: null };
  // Self-harm phrases such as "life is not worth living" are first-person by
  // nature even without an explicit pronoun.
  const educationalFrame = /\b(what (?:does|do|is|are)|explain|ruling on|according to|islamic (?:view|perspective|ruling)|is it (?:haram|halal|permissible)|what islam)\b/i.test(text);
  const selfHarmWithoutPronoun = SELF_HARM.test(text) && !educationalFrame;
  if (!FIRST_PERSON.test(text) && !selfHarmWithoutPronoun) {
    return { possibleDisclosure: false, category: null };
  }
  return { possibleDisclosure: true, category: pickCategory(text) };
}
