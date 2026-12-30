import { fromWiktionary } from './from-wiktionary.ts';
import { reader } from './spelling.ts';
import { type Dictionaries, wordCounts } from './sources.ts';
import { wiktionary } from './wiktionary.ts';

const at = (pattern: string): RegExp => new RegExp(pattern);
const VOWELS = 'aeiouyæøåéöäü';
const CONSONANTS = 'bcdfghjklmnpqrstvwxz';
/** With the stress and before a single consonant, a vowel is a long one, except before an m at the end. "+" and "-" say so where the rule fails. */
const LONG = `(?<=ˈ[${VOWELS}])(?=\\+|(?!-|(.)\\1|ms?$|[xj])(?:[${CONSONANTS}]?(?:[${VOWELS}]|s?$)|[bdfgklprstv](?:r[ae]|l[ae])|[kp]te?$|r[dn]|gn))`;
const long = (vowel: string): RegExp => at(`${vowel}${LONG}`);
/** "likte" has a long vowel, but "takte" and "sekt" do not. */
const longBeforeOne = (vowel: string): RegExp => at(`${vowel}(?![-]?kt)${LONG}`);
/** In front of these, a k, a g and an sk are soft. */
const SOFT = '(?=ˈ?(?:[iy]|ei|øy))';

const letters = reader([
  // "fore-" and "ut-" as in "foreslo" and "utvikling", and the g that is soft behind such a part: "utgivelse", "begynte".
  [/(?<=^fˈ)o(?=re)/, 'oː'], [/(?<=^ˈ)u(?=t[bdfghjklmnprstv])/, 'ʉː'], [/(?<=^ˈa)n(?=gi(?:r|tt|v|$))/, 'n'], [/(?<=^(?:be|ˈan|ˈut|ˈopp|ˈinn|ˈtil|tˈil))g(?=ˈ?(?:yn|i(?:r|tt|v|$)))/, 'j'],
  // French words: "regissør", "arrangert".
  [/(?<=^re)g(?=iss)/, 'ʃ'], [/(?<=^arra)ng(?=ˈ?e)/, 'n ʃ'],
  // Endings from other languages.
  [/llion/, 'l j uː n'],   [/(?:s?sj|tj|ti)(?=ˈo[-+]?n)/, 'ʃ'], [/(?<=sj)ˈo[-+]?n(?=$|e|s)/, 'ˈuː n'], [/(?<=a)sje/, 'ʃ ɛ'], [/[-+]/, ''],
  // Endings that keep the full vowel of the word they once were.
  [/(?<=[^ˈ]{2})het(?=$|en$|s$|er)/, 'h eː t'], [/(?<=[^ˈ]{2})bar(?=$|e$|t$)/, 'b ɑː r'], [/(?<=[^ˈ]{2})løs(?=$|e$|t$)/, 'l øː s'], [/(?<=[^ˈ]{2})skap(?=$|e)/, 's k ɑː p'], [/(?<=[^ˈ]{2})dag(?=$|en|er|s$)/, 'd ɑː ɡ'], [/(?<=[^ˈ]{2})tok(?=$)/, 't uː k'], [/(?<=[^ˈ]{2})hus(?=$|e)/, 'h ʉː s'],
  // Vowels.
  [/ˈei|ˈeg(?=n)/, 'ˈæ j'], [/ei/, 'æ j'], [/ˈau/, 'ˈæ w'], [/ˈøy/, 'ˈœ j'], [/øy/, 'œ j'], [/ˈai/, 'ˈa j'], [/ˈoi/, 'ˈɔ j'], [/ˈ/, 'ˈ'],
  [longBeforeOne('a'), 'ɑː'], [/a/, 'a'], [/é/, 'eː'], [at(`e${LONG}(?=r(?!e))`), 'æː'], [longBeforeOne('e'), 'eː'], [/(?<=ˈ)e(?=r)/, 'æ'], [/e/, 'ɛ'], [long('i'), 'iː'], [/i/, 'ɪ'],
  [/(?<=ˈ)o(?=e)/, 'uː'], [at(`o${LONG}(?=[vg]|\\+)`), 'oː'], [longBeforeOne('o'), 'uː'], [/(?<=ˈ)o(?=m[^m]|nd|kk?s?t|rt)/, 'ʊ'], [/o/, 'ɔ'],
  [long('u'), 'ʉː'], [/u(?=nk|kk|ng)/, 'ʊ'], [/[uü]/, 'ʉ̞'], [longBeforeOne('y'), 'yː'], [/y/, 'ʏ'], [long('å'), 'oː'], [/å/, 'ɔ'], [at(`[æä]${LONG}`), 'æː'], [/[æä]/, 'æ'], [at(`[øö]${LONG}`), 'øː'], [/[øö]/, 'œ'],
  // Consonants.
  [/skj|sj|sch|sh/, 'ʃ'], [/sc(?=ˈ?[eiyæø])/, 's'], [at(`sk${SOFT}`), 'ʃ'], [/kj|(?<!s)tj/, 'ç'], [at(`(?<!k)k${SOFT}`), 'ç'], [/ck/, 'k'],
  [/(?<=^|ˈ)[ghl]j|gj/, 'j'], [at(`(?<=^)g${SOFT}`), 'j'], [/(?<=i)g(?=$|e$|t$|st)/, ''], [/(?<=^)hv/, 'v'],
  [/ng(?=n)/, 'ŋ'], [/ng(?=ˈ?[rl])/, 'ŋ ɡ'], [/gn/, 'ŋ n'], [/ng/, 'ŋ'], [/n(?=k)/, 'ŋ'], [/(?<=n)d(?=$|e|s|t|ig)|(?<=l)d(?=$|s|t)/, ''], [/(?<=[^ˈ].*r)d(?=$|s$|t$)/, ''], [/(?<=ˈ[eøoy]\+?)d(?=$|t$)/, ''],
  [/bb?/, 'b'], [/cc?(?=ˈ?[eiyæø])/, 's'], [/ch|cc?/, 'k'], [/dt/, 't'], [/dd?/, 'd'], [/ff?|ph/, 'f'], [/g(?=t)/, 'k'], [/gg?/, 'ɡ'], [/h$/, ''], [/h/, 'h'], [/j/, 'j'], [/kk?/, 'k'], [/ll?/, 'l'],
  [/mm?/, 'm'], [/nn?/, 'n'], [/pp?/, 'p'], [/qu?/, 'k'], [/rr?/, 'r'], [/ss?/, 's'], [/th|tt?/, 't'], [/vv?|w/, 'v'], [/x/, 'k s'], [/zz?/, 's'],
]);

/** Beginnings without the stress. */
const PREFIX = /^(?!beste)(?:for(?=eld|en|ut)|(?:be|ge|for)(?=[^aeiouyæøå]+(?:[aiouyæøå]|e(?!$|[nrlt]s?$)))|i(?=gjen$|dag$|går$|kveld$|morgen$|stedet$)|e(?=nn?å$))/;
/** Endings from other languages, which take the stress, and what can follow them. */
const FOREIGN = /(?:(?<=[aeiouyæøå].*)[aeiouyæøå][^aeiouyæøå]*[^faeiouyæøå]isk|(?<=pr)oblem|(?<=regi)on|(?<=komm)un|(?<=yst|tr)em|(?<=fam)ilie|(?<=[aeiouyæøå].*[^aeiouyæøå])orie|(?<=tele|mikro|sakso)fon|(?<=[mb])illion|(?<=di|tri)ot|(?<=min)utt|(?<=sj|s)on|(?<=[aeiouyæøå].*[^aeiouyæøå])ør(?!n)|(?<=[aeiouyæøå].*)er(?=(?:e|es|er|t|te|ende|ing|ingen|inger|ingene)$)|(?<!^[^aeiouyæøå]*e)ist|(?<=[aeiouyæøå].*)ell|(?<=[aeiouyæøå].*)ent|ant|(?<=[aeiouyæøå].*)ur|(?<=[aeiouyæøå].*)ekt|(?<=[aeiouyæøå].*)ans|(?<=kv|ist|llig|lis|ref)ens|(?<=[aeiouyæøå].*[^aeiouyæøå])al|(?<=[aeiouyæøå].*[^aeiouyæøå])ær(?!t|l|i)|(?:i|jes)tet|(?<=[aeiouyæøå].*[^aeiouyæøå])an(?=sk|er)(?:sk|er)|ikk|(?<=[aeiouyæøå].*[^aeiouyæøå])i(?=$|en$|er$)|(?<=[aeiouyæøå].*[^aeiouyæøån])in|(?<=[aeiouyæøå].*[bpvt])il(?!l)|(?<=[aeiouyæøå].*)ade|(?<=[aeiouyæøå].*)ofe|(?<=ot)ek|(?<=[aeiouyæøå].*p)yr|(?<=av|pol)is(?!t)|at(?!t)|(?<=kontr)oll|(?<=kont)akt|(?<!l)øs|(?<=sek)und)(?:en|er|et|e|t|ene|te|ende|ing|ingen|inger|ingene|es|n|r|ne)?s?$/;

/** Verbs like "vurdere", which are told by their other forms. */
const verbs = new Set<string>();

function read(form: string): string | null {
  const text = form.normalize('NFD').replaceAll('a\u030a', 'å');
  const mark = text.search(/[\u0300\u0301]/);
  // A grave accent stands for a long vowel and an acute one for a short vowel. Two of the same consonant make it short again: "vite", but "visste".
  if (mark > 0) return letters(`${text.slice(0, mark - 1)}ˈ${text[mark - 1]}${text[mark] === '\u0300' && !/^(?:ei|øy|[ao]i|au)/.test(text[mark - 1]! + text[mark + 1]!) && !/^([^aeiouyæøå])\1/.test(text.slice(mark + 1)) ? '+' : '-'}${text.slice(mark + 1)}`.normalize('NFC'));
  const start = PREFIX.exec(form)?.[0].length ?? 0;
  const ending = FOREIGN.exec(form);
  // "vurdere" is a verb with the stress on this ending, unlike "høyere" and "lærere".
  const foreign = ending && /^eres?$/.test(ending[0]) && !verbs.has(form.replace(/s$/, '')) ? null : ending;
  const vowels = [...form.matchAll(/[aeiouyæøåéöäü]/g)].filter(({ index }) => index >= start);
  const stressed = vowels.find(({ index }) => foreign && index >= foreign.index) ?? vowels[0];
  if (!stressed) return null;
  // The e of "frekvens" is short, unlike that of "scenes", which has the same letters around it.
  const short = foreign && /^e(?:ns|kt)/.test(foreign[0]) && stressed.index === foreign.index;
  const full = foreign && /^ert/.test(foreign[0]) && stressed.index === foreign.index;
  return letters(`${form.slice(0, stressed.index)}ˈ${form[stressed.index]}${short ? '-' : full ? '+' : ''}${form.slice(stressed.index + 1)}`);
}

/** The weak e of endings. */
const WEAK = /(?<=ˈ.*)(?<= )ɛ(?=(?: [^ ː]+)?(?: s)?$|(?: [^ ]+)? [aeiouyɑɛæɪɔʊʏœøʉ]| [^ ]+ [^ ]+ [aɛ])/g;

const finish = (phonemes: string, word: string): string => (/rs(?!j)/.test(word) && !/sj|sk(?=[ijy])|(?<!r)sk|sch|sh/.test(word) ? phonemes.replace(/(r )?ʃ/, 'r s') : /r[td]s/.test(word) ? phonemes.replace('ʃ', 's') : /sl/.test(word) ? phonemes.replace('ʃ l', 's l') : phonemes)
  // The last of several stresses is the main one: "Europa".
  .replaceAll(/ˈ(?=.*ˈ)/g, '')
  .replaceAll(/ʉ(?![ː\u031e])/g, 'ʉ̞').replaceAll(/(?<![ɑeiɛæɒœøoʉuy])ː/g, '')
  .replace(/^(?!.*ˈ)(.*?)(\S+ː)(?=.* )/, '$1ˈ$2').replace(/^(?!.*ˈ)([^aeiouyɛæɪɔʊʏœøʉɑ]*)(?=.*[aeiouyɛæɪɔʊʏœøʉɑ].*[aeiouyɛæɪɔʊʏœøʉɑ])/, '$1ˈ')
  // In front of an r, an e is a little more open. Names have the same letter for it in every script: "Bergen".
  .replaceAll(/æ(?=ː? r)/g, 'ɛ')
  .replaceAll(WEAK, 'ɘ').replaceAll('ʋ', 'v')
  .replace(/(ˈ[aɛæɪɔʊʏœe]|ˈʉ̞) ([^ aeiɛæɪɔʊʏœøuyʉoɑ]+)(?= [aeiɛɘæɪɔʊʏœøuyʉoɑ])/, '$1 $2ː')
  // Scripts write this one with two letters, which nobody doubles: "konge".
  .replaceAll('ŋː', 'ŋ');

const USUAL: Readonly<Record<string, string>> = {
  // The most common words, some of which are short in spite of a single consonant.
  kan: 'k a n', men: 'm ɛ n', skal: 's k a l', hvis: 'v ɪ s', igjen: 'ɪ j ˈɛ n', vel: 'v ɛ l', mens: 'm ɛ n s', seks: 's ɛ k s', hardt: 'h a r t', sikkert: 's ˈɪ kː ɘ r t',
  alene: 'a l ˈeː n ɘ', lar: 'l ɑː r', rart: 'r ɑː r t', klart: 'k l ɑː r t', snart: 's n ɑː r t', fins: 'f ɪ n s', syns: 's ʏ n s', tilbake: 't ɪ l b ˈɑː k ɘ',
  engang: 'ˈeː n ɡ a ŋ', utrolig: 'ʉ̞ t r ˈuː l ɪ', fremdeles: 'f r ɛ m d ˈeː l ɘ s', ekte: 'ˈɛ k t ɘ', tidlig: 't ˈiː l ɪ', tidligere: 't ˈiː l ɪ ɘ r ɘ',
  tidligst: 't ˈiː l ɪ s t', rom: 'r ʊ m', rommet: 'r ˈʊ mː ɘ', trodde: 't r ˈʊ dː ɘ', trodd: 't r ʊ d', morsom: 'm ˈʊ r s ɔ m', morsomt: 'm ˈʊ r s ɔ m t',
  morsomme: 'm ˈʊ r s ɔ mː ɘ', tom: 't ʊ m', tomt: 't ʊ m t', dårlig: 'd ˈoː r l ɪ', farlig: 'f ˈɑː r l ɪ', ærlig: 'ˈɛː r l ɪ', senere: 's ˈeː n ɘ r ɘ', fortsett: 'f ˈʊ r t s ɛ t',
  fortsette: 'f ˈʊ r t s ɛ tː ɘ', fortsetter: 'f ˈʊ r t s ɛ tː ɘ r', politiet: 'p ɔ l ɪ t ˈiː ɘ',
  skogen: 's k ˈuː ɡ ɘ n', skogene: 's k ˈuː ɡ ɘ n ɘ', skoger: 's k ˈuː ɡ ɘ r', spilte: 's p ˈɪ l t ɘ', spilt: 's p ɪ l t', viste: 'v ˈiː s t ɘ', steder: 's t ˈeː d ɘ r',
  kontoret: 'k ɔ n t ˈuː r ɘ', kontor: 'k ɔ n t ˈuː r', kontorer: 'k ɔ n t ˈuː r ɘ r', spesielt: 's p ɛ s ɪ ˈɛ l t', spesiell: 's p ɛ s ɪ ˈɛ l', dessverre: 'd ɛ s v ˈɛ rː ɘ',
  personlig: 'p ɛ r s ˈuː n l ɪ', personlige: 'p ɛ r s ˈuː n l ɪ ɘ', pistolen: 'p ɪ s t ˈuː l ɘ n', øyne: 'ˈœ j n ɘ', greie: 'ɡ r ˈæ j ɘ', bodde: 'b ˈʊ dː ɘ',
  bodd: 'b ʊ d', alvorlig: 'a l v ˈoː r l ɪ', alvorlige: 'a l v ˈoː r l ɪ ɘ', maten: 'm ˈɑː t ɘ n', skipet: 'ʃ ˈiː p ɘ', håret: 'h ˈoː r ɘ', området: 'ˈɔ m r oː d ɘ',
  områder: 'ˈɔ m r oː d ɘ r', fukt: 'f ʊ k t', frukt: 'f r ʉ̞ k t', lukt: 'l ʊ k t', flukt: 'f l ʊ k t', bukt: 'b ʊ k t', luktet: 'l ˈʊ k t ɘ t', sikt: 's ɪ k t',
  plikt: 'p l ɪ k t', truffet: 't r ˈʊ fː ɘ t', forrige: 'f ˈɔ rː j ɘ', særlig: 's ˈɛː r l ɪ', særlige: 's ˈɛː r l ɪ ɘ', dårlige: 'd ˈoː r l ɪ ɘ', farlige: 'f ˈɑː r l ɪ ɘ',
  spiste: 's p ˈiː s t ɘ', hjernen: 'j ˈɛː r n ɘ n', tidlige: 't ˈiː l ɪ ɘ', advokat: 'a d v ʊ k ˈɑː t',
  knapt: 'k n a p t', hils: 'h ɪ l s', snilt: 's n ɪ l t', ed: 'eː d', dans: 'd a n s', hals: 'h a l s', puls: 'p ʉ̞ l s', igjennom: 'ɪ j ˈɛ nː ɔ m', enhver: 'ɛ n v ˈɛː r', team: 't iː m', poeng: 'p ʊ ˈɛ ŋ', poenget: 'p ʊ ˈɛ ŋ ɘ', pistol: 'p ɪ s t ˈuː l', million: 'm ɪ l j ˈuː n', lengre: 'l ˈɛ ŋ r ɘ', mangler: 'm ˈa ŋ l ɘ r',
  partiet: 'p a r t ˈiː ɘ', parti: 'p a r t ˈiː', partier: 'p a r t ˈiː ɘ r', dynastiet: 'd ʏ n a s t ˈiː ɘ', dynasti: 'd ʏ n a s t ˈiː', provins: 'p r ʊ v ˈɪ n s',
  provinsen: 'p r ʊ v ˈɪ n s ɘ n', provinser: 'p r ʊ v ˈɪ n s ɘ r', sesong: 's ɛ s ˈɔ ŋ', sesongen: 's ɛ s ˈɔ ŋ ɘ n', karriere: 'k a r ɪ ˈɛː r ɘ', periode: 'p ɛ r ɪ ˈuː d ɘ',
  perioden: 'p ɛ r ɪ ˈuː d ɘ n', perioder: 'p ɛ r ɪ ˈuː d ɘ r', erstattet: 'ɛ r s t ˈa tː ɘ t', erstatte: 'ɛ r s t ˈa tː ɘ', etterhvert: 'ɛ t ɘ r v ˈɛ r t',
  område: 'ˈɔ m r oː d ɘ',
  konsert: 'k ʊ n s ˈɛ r t', konserter: 'k ʊ n s ˈɛ r t ɘ r', konserten: 'k ʊ n s ˈɛ r t ɘ n', ekspert: 'ɛ k s p ˈɛ r t', eksperter: 'ɛ k s p ˈɛ r t ɘ r', annethvert: 'ˈɑː n t v ɛ r t',
  oktober: 'ɔ k t ˈuː b ɘ r', kvadratkilometer: 'k v a d r ˈɑː t ç ɪ l ʊ m eː t ɘ r', kilometer: 'ç ˈɪ l ʊ m eː t ɘ r',
  // Common on Wikipedia, and read wrongly by the rules.
  monark: 'm ʊ n ˈa r k', monarken: 'm ʊ n ˈa r k ɘ n', emir: 'ɛ m ˈiː r', januar: 'j a n ʉ̞ ˈɑː r', februar: 'f ɛ b r ʉ̞ ˈɑː r', november: 'n ʊ v ˈɛ m b ɘ r', desember: 'd ɛ s ˈɛ m b ɘ r', katolsk: 'k a t ˈuː l s k',
  katolske: 'k a t ˈuː l s k ɘ', verdenskrig: 'v ˈɛ r d ɘ n s k r iː ɡ', verdenskrigen: 'v ˈɛ r d ɘ n s k r iː ɡ ɘ n', mottok: 'm ˈuː t uː k', inntok: 'ˈɪ n t uː k', foretok: 'f ˈɔ r ɘ t uː k', roman: 'r ʊ m ˈɑː n',
  romanen: 'r ʊ m ˈɑː n ɘ n', romaner: 'r ʊ m ˈɑː n ɘ r', politiker: 'p ʊ l ˈiː t ɪ k ɘ r', politikere: 'p ʊ l ˈiː t ɪ k ɘ r ɘ', imidlertid: 'ɪ m ˈɪ d l ɘ r t iː d', selvstendig: 's ɛ l s t ˈɛ n d ɪ',
  selvstendige: 's ɛ l s t ˈɛ n d ɪ ɘ', moderne: 'm ʊ d ˈɛ r n ɘ', italiensk: 'ɪ t a l ɪ ˈeː n s k', italienske: 'ɪ t a l ɪ ˈeː n s k ɘ', dynastiets: 'd ʏ n a s t ˈiː ɘ t s', hverandre: 'v ɛ r ˈa n d r ɘ', drept: 'd r ˈɛ p t',
  drepte: 'd r ˈɛ p t ɘ', orden: 'ˈɔ r d ɘ n', ordenen: 'ˈɔ r d ɘ n ɘ n', dessuten: 'd ɛ s ˈʉː t ɘ n', amerikansk: 'a m ɛ r ɪ k ˈɑː n s k', amerikanske: 'a m ɛ r ɪ k ˈɑː n s k ɘ', utgitt: 'ˈʉː t j ɪ t', utgjør: 'ˈʉː t j øː r',
  utnevnt: 'ˈʉː t n ɛ v n t', utnevnte: 'ˈʉː t n ɛ v n t ɘ', utdannet: 'ˈʉː t d a n ɘ t', utbredt: 'ˈʉː t b r ɛ t', utviklet: 'ˈʉː t v ɪ k l ɘ t', utvidet: 'ˈʉː t v iː d ɘ t', europeisk: 'ɛ ʉ̞ r ʊ p ˈeː ɪ s k',
  europeiske: 'ɛ ʉ̞ r ʊ p ˈeː ɪ s k ɘ', storbritannia: 's t ˈuː r b r ɪ t a n ɪ a', areal: 'a r ɛ ˈɑː l', arealet: 'a r ɛ ˈɑː l ɘ', rovdyr: 'r ˈoː v d yː r', bispedømmet: 'b ˈɪ s p ɘ d œ m ɘ', innsjøen: 'ˈɪ n ʃ øː ɘ n',
  innsjø: 'ˈɪ n ʃ øː', overtok: 'ˈoː v ɘ r t uː k', statsoverhoder: 's t ˈɑː t s oː v ɘ r h uː d ɘ r', medlem: 'm ˈeː d l ɛ m', medlemmer: 'm ˈeː d l ɛ m ɘ r',
  // Names from all over the world.
  kina: 'ç ˈiː n a', kinas: 'ç ˈiː n a s', canada: 'k ˈa n a d a', usa: 'ʉː ɛ s ˈɑː', india: 'ˈɪ n d ɪ a', afrika: 'ˈɑː f r ɪ k a', amerika: 'a m ˈeː r ɪ k a', asia: 'ˈɑː s ɪ a', england: 'ˈɛ ŋ l a n d', london: 'l ˈɔ n d ɔ n',
  paris: 'p a r ˈiː s', berlin: 'b ɛ r l ˈiː n', wien: 'v ˈiː n', roma: 'r ˈuː m a', athen: 'a t ˈeː n', jerusalem: 'j ɛ r ˈʉː s a l ɛ m', tibet: 't ˈiː b ɛ t', kashmir: 'k a ʃ m ˈiː r', brasil: 'b r a s ˈiː l',
  burma: 'b ˈʉ̞ r m a', sovjetunionen: 's ɔ v j ˈɛ t ʉ̞ n ɪ uː n ɘ n', romerriket: 'r ˈuː m ɘ r iː k ɘ', maria: 'm a r ˈiː a', marie: 'm a r ˈiː ɘ', peter: 'p ˈeː t ɘ r', karl: 'k ˈɑː r l', henrik: 'h ˈɛ n r ɪ k',
  frans: 'f r ˈa n s', frank: 'f r ˈa ŋ k', oscar: 'ˈɔ s k a r', leo: 'l ˈeː u', jerevan: 'j ˈɛ r ɛ v a n', sparta: 's p ˈa r t a', jakob: 'j ˈɑː k ɔ p', vålerenga: 'v ˈoː l ɘ r ɛ ŋ a', stortinget: 's t ˈuː r t ɪ ŋ ɘ',
  storting: 's t ˈuː r t ɪ ŋ', fylkeskommune: 'f ˈʏ l k ɘ s k ʊ m ʉː n ɘ', online: 'ˈɔ n l aj n', regjeringsledere: 'r ɛ j ˈeː r ɪ ŋ s l eː d ɘ r ɘ', statsledere: 's t ˈɑː t s l eː d ɘ r ɘ',
  // As they are said, not as they are written, or without an entry.
  også: 'ˈɔ sː ɔ', løpet: 'l ˈøː p ɘ', deretter: 'd ɛ r ˈɛ tː ɘ r', dermed: 'd ɛ r m ˈeː', juni: 'j ˈʉː n ɪ', juli: 'j ˈʉː l ɪ', september: 's ɛ p t ˈɛ m b ɘ r', august: 'æ w ɡ ˈʉ̞ s t', inntil: 'ˈɪ n t ɪ l', inntekt: 'ˈɪ n t ɛ k t', inntekter: 'ˈɪ n t ɛ k t ɘ r', inntekten: 'ˈɪ n t ɛ k t ɘ n', oppført: 'ˈɔ p f øː r t', utført: 'ˈʉː t f øː r t', ifølge: 'ɪ f ˈœ l ɡ ɘ',
  antenne: 'a n t ˈɛ nː ɘ', antenner: 'a n t ˈɛ nː ɘ r', antennene: 'a n t ˈɛ nː ɘ n ɘ', millioner: 'm ɪ l j ˈuː n ɘ r', ingeniør: 'ɪ n ʃ ɛ n j ˈøː r', ingeniøren: 'ɪ n ʃ ɛ n j ˈøː r ɘ n', ingeniører: 'ɪ n ʃ ɛ n j ˈøː r ɘ r', ingeniørene: 'ɪ n ʃ ɛ n j ˈøː r ɘ n ɘ',
  landet: 'l ˈa nː ɘ', arbeidet: 'ˈa r b æ j d ɘ', vannet: 'v ˈa nː ɘ', rådet: 'r ˈoː d ɘ', stedet: 's t ˈeː d ɘ', forslaget: 'f ˈɔ r s l ɑː ɡ ɘ',
  ok: 'ʊ k ˈeː', herregud: 'h ɛ rː ɘ ɡ ˈʉː d', dit: 'd iː t', jaså: 'j ˈa s ɔ', nødt: 'n œ t', innom: 'ˈɪ nː ɔ m', bortsett: 'b ˈʊ r t s ɛ t', jævlig: 'j ˈæː v l ɪ', overraskelse: 'ɔ v ɘ r ˈa s k ɘ l s ɘ', naturligvis: 'n a t ˈʉː r l ɪ v iː s', jævelen: 'j ˈæː v ɘ l ɘ n',
  huset: 'h ˈʉː s ɘ', skriftet: 's k r ˈɪ f t ɘ', universitet: 'ʉ̞ n ɪ v ɛ r s ɪ t ˈeː t', universitetet: 'ʉ̞ n ɪ v ɛ r s ɪ t ˈeː t ɘ', statsminister: 's t ˈɑː t s m ɪ n ɪ s t ɘ r', regjeringen: 'r ɛ j ˈeː r ɪ ŋ ɘ n', regjering: 'r ɛ j ˈeː r ɪ ŋ', kommune: 'k ʊ m ˈʉː n ɘ', dagens: 'd ˈɑː ɡ ɘ n s', bestemor: 'b ˈɛ s t ɘ m uː r', fjorden: 'f j ˈuː r ɘ n',
  nøye: 'n ˈœ j ɘ', opprørt: 'ˈɔ p r øː r t', manns: 'm a n s', verdens: 'v ˈɛ r d ɘ n s', annet: 'ˈɑː n t', annen: 'ˈɑː ɘ n', seg: 's æ j', fortsatt: 'f ˈɔ r t s a t', forstå: 'f ɔ r s t ˈoː', løgn: 'l œ j n', design: 'd ɛ s ˈæ j n', forelder: 'f ɔ r ˈɛ l d ɘ r', gutt: 'ɡ ʉ̞ t', hallo: 'h a l ˈuː', akkurat: 'a k ʉ̞ r ˈɑː t', bord: 'b uː r', måned: 'm ˈoː n ɘ d', gård: 'ɡ oː r', sol: 's uː l', sola: 's ˈuː l a', solen: 's ˈuː l ɘ n',
  gratulerer: 'ɡ r a t ʉ̞ l ˈeː r ɘ r', gratulere: 'ɡ r a t ʉ̞ l ˈeː r ɘ', natur: 'n a t ˈʉː r', tide: 't ˈiː d ɘ', lunsj: 'l œ n ʃ', drikker: 'd r ˈɪ kː ɘ r', museum: 'm ʉ̞ s ˈeː ʉ̞ m', museet: 'm ʉ̞ s ˈeː ɘ', kurven: 'k ˈʉ̞ r v ɘ n', norsk: 'n ɔ r s k', man: 'm a n', ha: 'h ɑː', død: 'd øː d', gode: 'ɡ ˈuː ɘ', ham: 'h a m', jentene: 'j ˈɛ n t ɘ n ɘ',
};

/** Places and names that subtitles have too rarely, but texts about Norway do not. */
const NAMES: Readonly<Record<string, string>> = {
  åse: 'ˈoː s ɘ', ingmar: 'ˈɪ ŋ m a r', ålesund: 'ˈoː l ɘ s ʉ̞ n', kjell: 'ç ɛ l', trondheim: 't r ˈɔ n h æ j m', bodø: 'b ˈuː d øː', tromsø: 't r ˈʊ m s øː', sandnes: 's ˈa n n eː s', haugesund: 'h ˈæ w ɡ ɘ s ʉ̞ n', arendal: 'ˈɑː r ɘ n d ɑː l', skien: 'ʃ ˈeː ɘ n', narvik: 'n ˈa r v iː k', kirkenes: 'ç ˈɪ r k ɘ n eː s', lofoten: 'l ˈuː f uː t ɘ n', trøndelag: 't r ˈœ n d ɘ l ɑː ɡ',
  nordland: 'n ˈuː r l a n', troms: 't r ʊ m s', finnmark: 'f ˈɪ n m a r k', hordaland: 'h ˈɔ r d a l a n', rogaland: 'r ˈuː ɡ a l a n', vestfold: 'v ˈɛ s t f ɔ l', telemark: 't ˈeː l ɘ m a r k', buskerud: 'b ˈʉ̞ s k ɘ r ʉː', hedmark: 'h ˈeː d m a r k', oppland: 'ˈɔ p l a n', akershus: 'ɑː k ɘ r s h ˈʉː s',
  tønsberg: 't ˈœ n s b ɛ r ɡ', moss: 'm ɔ s', sandefjord: 's ˈa n ɘ f j uː r', larvik: 'l ˈa r v iː k', halden: 'h ˈa l d ɘ n', harstad: 'h ˈɑː r s t ɑː', kongsberg: 'k ˈɔ ŋ s b ɛ r ɡ', agder: 'ˈa ɡ d ɘ r', vestland: 'v ˈɛ s t l a n', romsdal: 'r ˈʊ m s d ɑː l', østfold: 'ˈœ s t f ɔ l',
  hardanger: 'h a r d ˈa ŋ ɘ r', fjordane: 'f j ˈuː r a n ɘ', geiranger: 'ɡ ˈæ j r a ŋ ɘ r', spitsbergen: 's p ˈɪ t s b ɛ r ɡ ɘ n', færøyene: 'f ˈɛː r œ j ɘ n ɘ', bokmål: 'b ˈuː k m oː l', riksmål: 'r ˈɪ k s m oː l', fylkesting: 'f ˈʏ l k ɘ s t ɪ ŋ',
  kari: 'k ˈɑː r ɪ', ole: 'ˈuː l ɘ', nils: 'n ɪ l s', odd: 'ɔ d', geir: 'ɡ æ j r', trond: 't r ɔ n', øystein: 'ˈœ j s t æ j n', sigrid: 's ˈɪ ɡ r ɪ', astrid: 'ˈa s t r ɪ', hamsun: 'h ˈa m s ʉ̞ n', undset: 'ˈʉ̞ n s ɛ t', heyerdahl: 'h ˈæ j ɘ r d ɑː l',
  ibsen: 'ˈɪ p s ɘ n', bjørnson: 'b j ˈøː r n s ɔ n', grieg: 'ɡ r ɪ ɡ', munch: 'm ʊ ŋ k', nansen: 'n ˈa n s ɘ n', amundsen: 'ˈɑː m ʉ̞ n s ɘ n', harald: 'h ˈɑː r a l', haakon: 'h ˈoː k ɔ n', håkon: 'h ˈoː k ɔ n', solberg: 's ˈuː l b ɛ r ɡ', støre: 's t ˈøː r ɘ', jens: 'j ɛ n s', hansen: 'h ˈa n s ɘ n', johansen: 'j ʊ h ˈa n s ɘ n', olsen: 'ˈuː l s ɘ n', larsen: 'l ˈɑː r s ɘ n', andersen: 'ˈa n ɘ r s ɘ n', nilsen: 'n ˈɪ l s ɘ n', kristiansen: 'k r ɪ s t ɪ ˈa n s ɘ n',
};
/** The case that places are used in the most: "Trondheims". */
const OF_NAMES = Object.fromEntries(Object.entries(NAMES).filter(([word]) => !word.endsWith('s')).map(([word, ipa]) => [`${word}s`, `${ipa} s`]));

const LANGUAGE = 'Norwegian Bokmål';
const CODE = 'no';

/** Nouns with "the", as "huset": their t is silent, but not that of "kastet" ("thrown"). */
async function silentT(): Promise<ReadonlySet<string>> {
  const entries = await wiktionary(LANGUAGE, new Set((await wordCounts(CODE)).map(([word]) => word)));
  const nouns = new Set<string>(), others = new Set<string>();
  for (const { word, pos, forms } of entries) {
    if (pos !== 'noun') for (const form of [word, ...forms]) others.add(form);
    else for (const form of forms) if (form.endsWith('et') && form.startsWith(word.slice(0, -2)) && form.length > word.length) nouns.add(form);
  }
  return new Set([...nouns].filter((form) => !others.has(form)));
}

export const norwegian = async (): Promise<Dictionaries> => {
  const words = new Set((await wordCounts(CODE)).map(([word]) => word));
  for (const word of words) {
    if (!word.endsWith('ere')) continue;
    const attested = [`${word}r`, `${word.slice(0, -1)}t`].every((form) => words.has(form));
    if (attested || (/(?:is|ul|sjon)ere$/.test(word) && !words.has(`${word.slice(0, -1)}ne`))) verbs.add(word);
  }
  const silent = await silentT();
  return fromWiktionary({
  language: LANGUAGE,
  code: CODE,
  letters: /^[a-zæøåéèêóòôöäü]+$/,
  dialects: { 'nb-no': (tags) => (tags.length === 0 ? 0.5 : /unstressed|dialect|Bergen|Trøndelag|Stavanger|Fredrikstad/i.test(tags.join()) ? null : 1) },
  // A space in here would rule the word out. The marks for the two melodies stand where the stress is.
  changes: [[/ʂː?ʈ/g, 'rst'], [/[²¹]ˈ?/g, 'ˈ'], [/[ˌ.]/g, ''], [/[\u0302\u030c\u0300\u0301]/g, ''], [/[ʂ]/g, 'ʃ'], [/ʈ/g, 'rt'], [/ɖ/g, 'rd'], [/ɳ/g, 'rn'], [/ɭ|ɽ/g, 'l'], [/œɥː?/g, 'œj'], [/œʉ\u032f?/g, 'æw'], [/(?<!ə)([nl])\u0329/g, 'ə$1'], [/ə/g, 'ɛ'], [/[ɹɾʁ]/g, 'r'], [/[æa][ʉʊu](?!ː)\u032f?/g, 'æw'], [/[æa][ɪi](?!ː)\u032f?/g, 'æj'], [/[œøɔ][ʏyɪ]\u032f?/g, 'œj'], [/ʔ/g, 't'], [/ɑ(?!ː)/g, 'a'], [/e(?!ː)/g, 'ɛ'], [/i(?!ː)/g, 'ɪ'], [/o(?!ː)/g, 'ɔ'], [/u(?!ː)/g, 'ʊ'], [/y(?!ː)/g, 'ʏ'], [/ø(?!ː)/g, 'œ']],
  finish: (phonemes, word) => (silent.has(word) ? finish(phonemes, word).replace(/(?<=ɘ) t$/, '') : finish(phonemes, word)),
  derive: (word, formsOf) => (word.endsWith('s') ? formsOf(word.slice(0, -1)).map((form) => `${form}s`) : []),
  read,
  marks: /[aeiouyæøå]/,
  usual: { ...USUAL, ...NAMES, ...OF_NAMES },
  // English words that the rules would read.
  without: ['the', 'this', 'its', 'los'],
});
};
