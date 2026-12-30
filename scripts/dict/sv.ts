import { fromWiktionary } from './from-wiktionary.ts';
import { reader } from './spelling.ts';
import type { Dictionaries } from './sources.ts';

const at = (pattern: string): RegExp => new RegExp(pattern);
const VOWELS = 'aeiouyåäöéü';
const CONSONANTS = 'bcdfghjklmnpqrstvwxz';
/** With the stress and before a single consonant, a vowel is a long one. An n or m at the end leaves it short, but for the n in "sjön", "från" and "syn". "+" and "-" say so where the rule fails. */
const LONG = `(?<=ˈ[${VOWELS}])(?=\\+|(?!-|(.)\\1|ms?$|(?<![öåy])ns?$)(?:[${CONSONANTS}]?(?:[${VOWELS}]|s?$)|[bdfgklprsv](?:r[ae]|l[ae])$|[kp]tes?$|vdes?$|r[dn]))`;
const long = (vowel: string): RegExp => at(`${vowel}${LONG}`);
/** In front of these and with the stress, or at the beginning of a word, a k, a g and an sk are soft. */
const SOFT = '(?=ˈ?[eiyäöé])';
const ONSET = `(?:(?<=^)|(?=ˈ))`;

const letters = reader([
  // Endings from other languages.
  [/(?:ti|ssi|si|gi)(?=ˈo[-+]?n)/, 'ʂ'], [/tion(?=ˈ[ae]l)/, 'ʂ ʊ n'], [/(?<=männ)isk/, 'ɪ ʂ'], [/(?<=[aeiouyåäö].*ˈa)ge$/, 'ʂ'], [/[-+]/, ''], [/(?<=i)ˈo[-+]?n(?=$|e|s)/, 'ˈuː n'], [/ˈö[-+]?r(?=$|e|s)/, 'ˈœː r'],
  // Endings that keep the full vowel of the word they once were.
  [/(?<=[^ˈ]{2})het(?=$|en$|s$|er)/, 'h eː t'], [/(?<=[^ˈ]{2})bar(?=$|a$|t$)/, 'b ɑː r'], [/(?<=[^ˈ]{2})lös(?=$|a$|t$)/, 'l øː s'], [/(?<=[^ˈ]{2})skap(?=$|e)/, 's k ɑː p'], [/(?<=[^ˈ]{2})tid(?=$|en$|er|s$)/, 't iː d'], [/(?<=[^ˈ]{2})dag(?=$|en$|ar|s$)/, 'd ɑː ɡ'], [/(?<=[^ˈ]{2})hus(?=$|et|en)/, 'h ʉː s'],
  [/(?<=[^ˈ]{2})tog(?=s?$)/, 't uː ɡ'], [/(?<=[^ˈ]{2})stod(?=s?$)/, 's t uː d'], [/(?<=[^ˈ]{2})bord(?=$|et|en|s$)/, 'b uː r d'],
  // Vowels.
  [/ˈau/, 'ˈa w'], [/ˈeu/, 'ˈɛ w'], [/ˈ/, 'ˈ'],
  [long('a'), 'ɑː'], [/a/, 'a'], [/é/, 'eː'], [long('e'), 'eː'], [/e/, 'ɛ'], [long('i'), 'iː'], [/i/, 'ɪ'], [long('o'), 'uː'], [/(?<!ˈ)o(?=r(?:na)?s?$|$)/, 'ʊ'], [/o/, 'ɔ'],
  [long('u'), 'ʉː'], [/u/, 'ɵ'], [long('y'), 'yː'], [/[yü]/, 'ʏ'], [long('å'), 'oː'], [/å/, 'ɔ'], [at(`ä${LONG}(?=r)`), 'æː'], [/ä(?=r)/, 'æ'], [long('ä'), 'ɛː'], [/ä/, 'ɛ'],
  [at(`ö${LONG}(?=r)`), 'œː'], [long('ö'), 'øː'], [/ö/, 'œ'],
  // Consonants.
  [/s[kt]j|sj|sch|sh|ch/, 'ʂ'], [/(?<=i)gt$/, 't'], [/bb?(?=t$)/, 'p'], [at(`sk${ONSET}${SOFT}`), 'ʂ'], [/tj|kj/, 'ɕ'], [/ck/, 'k'], [at(`(?<=^|[^s])k${ONSET}${SOFT}`), 'ɕ'],
  [/^[dghl]j/, 'j'], [at(`g${ONSET}${SOFT}`), 'j'], [/(?<=[lr])g(?=$|[ae]?[rs]?$|en$)/, 'j'], [/gn/, 'ŋ n'], [/ng/, 'ŋ'], [/n(?=k)/, 'ŋ'],
  [/bb?/, 'b'], [/cc(?=ˈ?[eiy])/, 'k s'], [/c(?=ˈ?[eiy])/, 's'], [/c/, 'k'], [/dd?t?(?<!dt)/, 'd'], [/g(?=t)/, 'k'], [/dt|th|tt?/, 't'], [/ff?|ph/, 'f'], [/gg?/, 'ɡ'], [/h/, 'h'], [/j/, 'j'], [/kk?/, 'k'], [/ll?/, 'l'],
  [/mm?/, 'm'], [/nn?/, 'n'], [/pp?/, 'p'], [/qv?/, 'k'], [/rr?/, 'r'], [/ss?/, 's'], [/[vw]/, 'v'], [/x/, 'k s'], [/zz?/, 's'],
]);

/** Beginnings without the stress. */
const PREFIX = /^(?:(?:be|ge|för)(?=[^aeiouyåäö]+(?:[aiouyåäö]|e(?!$|[nrlt]s?$)))|i(?=gen$|dag|går|kväll|morgon|morse|håg|väg|gång|från|hjäl|stället)|e(?=mot$)|ty(?=värr$)|a(?=djö$))/;
/** The stress is right before these: "politisk", "professor". */
const BEFORE = /(?<=[aeiouyåäö].*)[aeiouyåäö](?=[^aeiouyåäö]+(?:(?<!s[rd]|[^aeiouynr]d|[^aeioy]f|fr)isk(?:a|as|e|t)?|(?<=[aiu]t|[aeiou]kt|[fpr]ess|ens)or(?:n|ns|s)?)$)/;
/** Endings from other languages, which take the stress, and what can follow them. */
const FOREIGN = new RegExp('(?:(?<=[^aeiouyåäö]i)on|(?<=[aeiouyåäö].*[^k])ör|(?<=[aeiouyåäö].*)er(?=(?:a|ar|as|at|ats|ad|ade|ades|ande|ing|ingen|ingar|ingarna)$)|ist|eral|onal|ital|ial|ikal|iral|(?<=b)lem|(?<=it)et|(?<=[aeiouyåäö].*[^hdaeiouyåäö])är(?!n)|(?<=(?:iv|r[mtn]|er|in|on|ok|ot|tr|ap))al|(?<=ol)og|(?<!v)ent|ant'
  + '|ell|(?<!l)ik(?=en$|er$|$)|(?<=[aeiouyåäö].*)eri(?=$|er|et|n)|(?:er|ig|ist|et|id|kv)ens|(?:ul|er|st|in|li)ans|at(?=er)|(?<=t)ur(?=en$|er$|$)|(?<=[aeiouyåäö].*)ekt|(?<=ex)akt|(?<=pol)is|(?<=min)ut|(?<=hist)ori|(?<=fam)ilj|(?<=kapt)en|(?<=(?:ut|sk|ic))in(?=$|en|er))'
  + '(?:en|er|et|n|t|a|ar|as|at|ats|ad|ade|ades|ande|ing|ingen|ingar|ingarna|erna|na|igt?|iga)?s?$');

/** The first syllable has the stress, except for some prefixes. Endings from other languages take it. */
function read(form: string): string | null {
  const text = form.normalize('NFD');
  // A grave accent stands for a long vowel and an acute one for a short vowel, except in words such as "idé".
  const mark = text.search(/[\u0300\u0301]/);
  if (mark > 0) {
    const vowel = /[åäö]$/.test(text.slice(0, mark).normalize('NFC')) ? mark - 2 : mark - 1;
    const after = text.slice(mark + 1);
    // The mark comes from another form at times, which has fewer consonants or more: "min" and "mitt".
    const isLong = /^([^aeiouy])(?!\1)[aeiouy][^aeiouy]*$/.test(after) ? true : /^([^aeiouy])\1/.test(after) ? false : text[mark] === '\u0300' || /^\u0301(?:$|er|n|s$|t)/.test(text.slice(mark));
    return letters((text.slice(0, vowel) + 'ˈ' + text.slice(vowel, mark) + (isLong ? '+' : '-') + text.slice(mark + 1)).normalize('NFC'));
  }
  const start = PREFIX.exec(form)?.[0].length ?? 0;
  const foreign = FOREIGN.exec(form);
  const before = BEFORE.exec(form);
  const vowels = [...form.matchAll(/[aeiouyåäöéü]/g)].filter(({ index }) => index >= start);
  const stressed = (before && vowels.find(({ index }) => index === before.index)) ?? vowels.find(({ index }) => foreign && index >= foreign.index) ?? vowels[0];
  return stressed ? letters(form.slice(0, stressed.index) + 'ˈ' + form.slice(stressed.index)) : null;
}

/** The weak e of endings is that of German, which every script writes with an e. An "ä" is never weak. */
const WEAK = /(?<=ˈ.*)(?<= )ɛ(?=(?: [^ ː]+)?(?: s)?$|(?: [^ ]+)? [aeiouyɑɛæɪɔʊɵʏœøʉ]| [^ ]+ [^ ]+ [aɛ])/g;

/** A consonant after a short vowel with the stress is always long. It is only written between vowels, where the syllables part. */
const finish = (phonemes: string, word: string): string => (/rs(?![jkt])/.test(word) && !/[sck][jh]|sk/.test(word) ? phonemes.replace(/(r )?ʂ/, 'r s') : phonemes.replace(/ʂː? r t/, 'r s t'))
  .replaceAll(/(?<![ɑeiɛæɒœøoʉuy])ː/g, '')
  // A few entries lack the stress. It is on a long vowel, or on the first one.
  .replace(/^(?!.*ˈ)(.*?)(\S+ː)(?=.* )/, '$1ˈ$2').replace(/^(?!.*ˈ)([^aeiouyɛæɪɔʊɵʏœøʉɑ]*)(?=.*[aeiouyɛæɪɔʊɵʏœøʉɑ].*[aeiouyɛæɪɔʊɵʏœøʉɑ])/, '$1ˈ')
  // In front of an r, an e is a little more open. Names have the same letter for it in every script: "Värmland".
  .replaceAll('æ', 'ɛ').replace(/ˈøː(?= r)/, 'ˈœː')
  .replaceAll(WEAK, word.includes('ä') ? 'ɛ' : 'ɘ')
  .replace(/(ˈ[aɛæɪɔʊɵʏœe]) ([^ aeiɛæɪɔʊɵʏœøuyʉoɑ]+)(?= [aeiɛɘæɪɔʊɵʏœøuyʉoɑ])/, '$1 $2ː')
  // Scripts write this one with two letters, which nobody doubles: "kungen".
  .replaceAll('ŋː', 'ŋ').replaceAll('ɵ', 'ʉ̞');

/** Places and names that subtitles have too rarely, but texts about Sweden do not. */
const NAMES: Readonly<Record<string, string>> = {
  köping: 'ɕ ˈøː p ɪ ŋ', lidköping: 'l ˈiː d ɕ øː p ɪ ŋ', enköping: 'ˈeː n ɕ øː p ɪ ŋ', eskilstuna: 'ˈɛ s k ɪ l s t ʉː n a', karlstad: 'k ˈɑː r l s t a d', södertälje: 's œ d ɛ r t ˈɛ l j ɘ', trollhättan: 't r ɔ l h ˈɛ tː a n',
  luleå: 'l ˈʉː l ɘ ɔ', skellefteå: 'ʂ ɛ l ˈɛ f t ɘ ɔ', kalmar: 'k ˈa l m a r', mölndal: 'm ˈœ l n d ɑː l', skövde: 'ʂ ˈœ v d ɘ', karlskrona: 'k ɑː r l s k r ˈuː n a', uddevalla: 'ʉ̞ d ɛ v ˈa lː a', landskrona: 'l a n d s k r ˈuː n a',
  motala: 'm ˈuː t a l a', borlänge: 'b ˈuː r l ɛ ŋ ɘ', kiruna: 'k ˈiː r ʉ n a', varberg: 'v ˈɑː r b ɛ r j', norrland: 'n ˈɔ r l a n d', svealand: 's v ˈeː a l a n d', götaland: 'j ˈøː t a l a n d', västergötland: 'v ˈɛ s t ɘ r j œ t l a n d', östergötland: 'ˈœ s t ɘ r j œ t l a n d',
  halland: 'h ˈa lː a n d', jämtland: 'j ˈɛ m t l a n d', härjedalen: 'h ˈɛ r j ɘ d ɑː l ɘ n', södermanland: 's ˈœ d ɘ r m a n l a n d', dalsland: 'd ˈɑː l s l a n d', närke: 'n ˈɛ r k ɘ', medelpad: 'm ˈeː d ɘ l p ɑː d', vättern: 'v ˈɛ tː ɘ r n', vänern: 'v ˈɛː n ɘ r n', mälaren: 'm ˈɛː l a r ɘ n',
  trelleborg: 't r ɛ l ɘ b ˈɔ r j', mora: 'm ˈuː r a', sigtuna: 's ˈɪ ɡ t ʉː n a', arvika: 'ˈa r v iː k a', palme: 'p ˈa l m ɘ', åsa: 'ˈoː s a', ingmar: 'ˈɪ ŋ m a r', selma: 's ˈɛ l m a', alfred: 'ˈa l f r ɛ d', ericsson: 'ˈeː r ɪ k s ɔ n',
  uppland: 'ˈʉ̞ p l a n d', lars: 'l ˈɑː r s', nils: 'n ˈɪ l s', karin: 'k ˈɑː r ɪ n', elisabeth: 'ɛ l ˈiː s a b ɛ t', ingrid: 'ˈɪ ŋ r ɪ d', astrid: 'ˈa s t r ɪ d', håkan: 'h ˈoː k a n', lennart: 'l ˈɛ nː a r t', gunnar: 'ɡ ˈʉ̞ nː a r',
  svensson: 's v ˈɛ n s ɔ n', johansson: 'j ˈuː h a n s ɔ n', karlsson: 'k ˈɑː r l s ɔ n', nilsson: 'n ˈɪ l s ɔ n', eriksson: 'ˈeː r ɪ k s ɔ n', larsson: 'l ˈɑː r s ɔ n', olsson: 'ˈuː l s ɔ n', persson: 'p ˈɛ r s ɔ n', gustafsson: 'ɡ ˈʉ̞ s t a f s ɔ n', pettersson: 'p ˈɛ tː ɘ r s ɔ n',
  hansson: 'h ˈa n s ɔ n', jansson: 'j ˈɑː n s ɔ n', bengtsson: 'b ˈɛ ŋ t s ɔ n', strindberg: 's t r ˈɪ n d b ɛ r j', lagerlöf: 'l ˈɑː ɡ ɘ r l øː v', bergman: 'b ˈɛ r j m a n', umeå: 'ˈʉː m ɘ ɔ',
};
/** The case that places are used in the most: "Skövdes". */
const OF_NAMES = Object.fromEntries(Object.entries(NAMES).filter(([word]) => !word.endsWith('s')).map(([word, ipa]) => [`${word}s`, `${ipa} s`]));

const USUAL: Readonly<Record<string, string>> = {
  // As they are said, not as they are written.
  jag: 'j ɑː', det: 'd eː', de: 'd ɔ m', dem: 'd ɔ m', och: 'ɔ', är: 'ɛː', att: 'a t', en: 'ɛ n', med: 'm eː d', mig: 'm ɛ j', dig: 'd ɛ j', sig: 's ɛ j', till: 't ɪ l', vad: 'v ɑː', ett: 'ɛ t', den: 'd ɛ n', dom: 'd ɔ m', min: 'm ɪ n', man: 'm a n', hon: 'h ʊ n', hit: 'h iː t', va: 'v ɑː', bor: 'b uː r', kör: 'ɕ œː r', köra: 'ɕ ˈœː r a', körs: 'ɕ œː r s', hos: 'h ʊ s', tja: 'ɕ ɑː', la: 'l ɑː',
  ens: 'ɛ n s', ont: 'ʊ n t', ok: 'ʊ k ˈeː', gamla: 'ɡ ˈa m l a', trodde: 't r ˈʊ dː ɛ', miljoner: 'm ɪ l j ˈuː n ɛ r', herregud: 'h ɛ rː ɛ ɡ ˈʉː d',
  andra: 'ˈa n d r a', fan: 'f ɑː n', båt: 'b oː t', hustru: 'h ˈʉ̞ s t r ʉ', fyra: 'f ˈyː r a', middag: 'm ˈɪ dː a ɡ', sade: 's ˈɑː d ɛ', varann: 'v a r ˈa n', karl: 'k ɑː r', drog: 'd r uː ɡ', drogs: 'd r uː ɡ s', mod: 'm uː d', arbetet: 'ˈa r b eː t ɛ t', arbeten: 'ˈa r b eː t ɛ n', bit: 'b iː t', lov: 'l oː v', öst: 'œ s t', svans: 's v a n s', beter: 'b ɛ t ˈeː r', inför: 'ˈɪ n f œː r',
  människor: 'm ˈɛ nː ɪ ʂ ʊ r', människorna: 'm ˈɛ nː ɪ ʂ ʊ r n a', genast: 'j ˈeː n a s t', sin: 's ɪ n', din: 'd ɪ n', plats: 'p l a t s', första: 'f ˈœ r s t a', sjön: 'ʂ øː n', vän: 'v ɛ n', erik: 'ˈeː r ɪ k', universitet: 'ʉ̞ n ɪ v ɛ r s ɪ t ˈeː t',
  // Compounds and loanwords that the rules take for others.
  kvadratkilometer: 'k v a d r ˈɑː t ɕ ɪ l ʊ m eː t ɘ r', ledamot: 'l ˈeː d a m uː t', ordförande: 'ˈuː r d f œ r a n d ɘ', exempel: 'ɛ k s ˈɛ m p ɘ l', amerikansk: 'a m ɛ r ɪ k ˈɑː n s k', amerikanska: 'a m ɛ r ɪ k ˈɑː n s k a', amerikanskt: 'a m ɛ r ɪ k ˈɑː n s k t', arbetade: 'ˈa r b eː t a d ɘ', online: 'ˈɔ n l aj n',
  terrängen: 't ɛ r ˈɛ ŋ ɘ n', gången: 'ɡ ˈɔ ŋ ɘ n', engelska: 'ˈɛ ŋ ɘ l s k a',
  vars: 'v a r s', genom: 'j ˈeː n ɔ m', kön: 'ɕ øː n', dags: 'd a k s', ledsen: 'l ˈɛ s ɛ n', ovan: 'ˈoː v a n', skjuts: 'ʂ ʉ̞ t s', vikt: 'v ɪ k t', kalle: 'k ˈa lː ɛ', paris: 'p a r ˈiː s',
};

export const swedish = (): Promise<Dictionaries> => fromWiktionary({
  language: 'Swedish',
  code: 'sv',
  letters: /^[a-zåäöéü]+$/,
  dialects: { 'sv-se': (tags) => (tags.length === 0 ? 0.5 : /^(?:Sweden|Central-Sweden|in Central Sweden|Standard|nonstandard, nonetheless common)$/.test(tags.join()) ? 1 : null) },
  // The sound of "sju" is made in many ways. The one of the north is the nearest to those that scripts have a letter for.
  // A space in here would rule the word out, so the sounds of "rt" and the like stand without one.
  // The marks for the two melodies stand where the stress is, and the second one has a weaker stress of no meaning.
  changes: [[/^\/x|^\[x/, 'ʂ'], [/[²¹]ˈ?/g, 'ˈ'], [/ˌ/g, ''], [/ɧ/g, 'ʂ'], [/ʂʈ/g, 'rst'], [/ʈ/g, 'rt'], [/ɖ/g, 'rd'], [/ɳ/g, 'rn'], [/ɭ/g, 'rl'], [/ə/g, 'ɛ'], [/ɹ|ɾ/g, 'r'], [/ʊ(?!\u032f)/g, 'ʊ']],
  finish,
  read,
  marks: /[aeiouyåäö]/,
  usual: { ...USUAL, ...NAMES, ...OF_NAMES },
  // An old spelling of "te", but in texts of today only the English word.
  without: ['the'],
});
