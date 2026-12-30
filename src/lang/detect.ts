import { lower, STRESS_MARK } from './words.ts';

// Function words make up about half of running text and differ sharply between
// languages, so short lists of them tell sentences apart without a model.
const lists: Record<string, string> = {
  en: "a the of and to in is was that for it with as his he be on by at have are not this but had they you which from she or an were we their been has when who will more no if out so what up its about into than them can only other time some could these two may then do any my now such like our over me even most after also did many before must through years where much your way down should because each just those how too good very make world still see own work long here get both between life being under never day same another know while last might us great year off come since against go came right used take three i i'm it's don't didn't doesn't isn't i've you're he's she's that's there's can't won't let's her",
  de: 'der die das und ist nicht ein eine einen einem einer zu den dem des mit auf für von im sich auch es ich du er sie wir ihr war sind hat haben wird werden als wie bei nach aus nur noch aber oder wenn dass kann mein dein sein hast bin was wo hier so in an am um man mir mich ab bis pro ja da will also los nie na her je tu',
  nl: 'de of het een en van is dat niet te zijn op aan met voor er maar om hem ze hij ik je was in die ook als wat bij naar uit nog wel geen heeft hebben deze dit mijn jij wij we kan me ben u dan hier ja moet nu over al ons had wie even hun na kun af tot ter',
  af: 'die nie het en van is in n vir te sy hy ek jy ons hulle wat met op aan was om dit sal kan my moet',
  fr: "le la les de des du et est un une que qui dans pour pas sur au aux il elle je tu nous vous ce cette ces se sa son ses ne en avec par plus sont a ont été mais ou où c'est j'ai qu'il d'un d'une l'a n'est mon ma mes on l' d' c' j' n' s' m' t' qu' lui leur leurs cet entre aussi sous depuis être était à me si y non te as es eu nos",
  es: 'el he a la los las de del y es un una que en por para con no se su sus lo al como más pero este esta yo tú él ella ha han son está fue muy me mi te le qué si entre también cuando desde sobre donde hasta sin uno ser era tu ya nos ti ni o os e has les ve u',
  pt: 'o a os as de do da dos das e é um uma que em no na nos nas por para com não se seu sua mais mas como eu ele ela você está foi são muito me meu minha isso tem pelo pela também ao aos à às entre quando até são ser foram num numa te era ou ter sobre esse essa este esta sem nem desde pro tu ti lhe seus suas há já',
  it: "il lo la i gli le di del della dei delle nel nella e è è un una che in per con non si su al alla da come più ma questo questa io tu lui lei sono ha ho hanno era mi ti ci se mio mia l' un' d' c' dell' all' nell' dall' sull' anche alla dal dalla sul essere stato era tra a no qui me te quando ne va mai o sua ad vi ce però fra ve do",
  sv: 'och att det som en ett på är av för med den till inte har de jag han hon vi du om var men sig från så kan när man ska min mig i upp efter eller också vara varit blir blev hade skulle kunde ville någon något mycket mellan bara vad',
  da: 'og at det som en et på er af for med den til ikke har de jeg han hun vi du om var men sig fra så kan når man skal min mig i ud op efter eller også være været bliver blev hvor havde skulle kunne ville nogen noget meget mellem bare hvad',
  no: 'og at det som en et på er av for med den til ikke har de jeg han hun vi du om var men seg fra så kan når man skal min meg i ei hva ut opp etter eller også være vært blir ble hvor hadde skulle kunne ville noen noe mye enn mellom nå bare',
  pl: 'i to a go by w na z się nie to do że jest o jak po co za od tak dla był ma są ale czy mnie mi ja ty on ona już tylko przez są jego oraz lub przy być został która który które ci tu ze nas no ich te je ta sam was u my im ile nad pan we',
  cs: 'a je v na se že to s z do o k i ve za by ale jako po jsou byl byla bylo si jeho nebo pro od které který která při tak jsem není být má co jen už až také podle ne já mi jak ty tu ho ji ta sem u on ze ona ke nad velmi když protože jsme jste jejich mezi ještě pouze mohou tohle jít ven než čas nemám nechce',
  sk: 'a je v na sa že to s z do o k aj vo za by ale ako po sú bol bola bolo si jeho alebo pre od ktoré ktorý ktorá pri tak som nie byť má čo len už až tiež podľa mi tu ja ma ho ty ti so my tú nad im ona pretože keď veľmi toto čas iba nemám nechce ísť',
  hu: 'a az és hogy nem is egy van volt meg ez de ha csak már mint el még ki vagy én te ő mi azt ezt akkor lehet kell után között által pedig sem ne mit most be le ma na más se este ja hat há',
  fi: 'ja on ei se että hän oli ovat mutta kuin niin tai jos myös sen joka mitä minä sinä me te he en ole olla kun vain nyt mukaan sekä jotka hänen et ne jo no oma alla koska eikä minulla sinulla hänellä tämä todella',
  tr: 've bir bu da de için ile ne o ama çok gibi daha var ben sen biz mi mı değil olarak olan en ya kadar sonra her ki tarafından ise evet hayır şimdi burada şey neden nasıl benim senin bana sana onu ona onun bunu şu yok hiç çünkü diye kim nerede bunun beni seni zaman iyi böyle bütün hem az su bin hasta',
  ro: 'și în de a la cu nu este o un din pe că ce mai care pentru sunt să se au fost sau ca dar eu tu el ea al ale lui prin după fi am te da sa va cum si ei ne era are le ma om una mi sus ele uit foarte vreau acum aici unde când bine nimic numai despre asta',
  hr: 'je i u na se da su za od s a kao iz ne to o koji koja koje ili bio bila sam si što ali po do nije bi će te sa ti mi ja ako kad nas ona vi tu ni dan im jako ta nisam nemam vremena ovo vrlo sve želi kako samo',
  sl: 'je in na se da so za v od s z kot iz ne to o ki ali bil bila sem si kaj pa po do ni bi tudi lahko pri ter',
  ca: "el la els les de del dels i a que en un una per amb no és es al als més com va són ha han o però aquest aquesta seva seu l' d' s' n' hi ser són també d'un d'una molt quan què perquè pel pels seus seves ho està hem tot",
  id: 'yang dan di ke dari ini itu untuk dengan tidak dalam pada adalah akan saya kamu dia mereka kami kita juga oleh ada bisa atau sebagai telah lebih karena tak ya sudah belum mau apa bukan jika kalau sangat bagus buku punya waktu tapi keluar rumah',
  et: 'ja on ei see et ta oli kui ka aga või mis kes ma sa me te nad oma ning selle seda mille olid nagu',
  lt: 'ir yra į iš kad su ne tai o kaip bet buvo jo jos aš tu jis ji mes jie ar per nuo dėl iki apie taip pat',
  la: 'et in est non ad cum ut sed qui quae quod ex ab de per sunt esse enim hoc si aut atque',
  ru: 'и в не на что с он как это по но я к у из за а то все она так его от о же был для бы мы ты вы они или её их быть при также была было были который которые да до со во про без если уже еще ещё когда только очень этот эта эти этого нет есть может чтобы себя меня мне нас вас им там много себе того',
  uk: 'і в у не на що з він як це по але я до та за а то все вона так його від про же був для би ми ти ви вони або її їх бути при також була було були який які є й із зі да о уже без той во ще дуже якщо коли тільки цей ця ці того може щоб себе мене нас вас їм немає після через там много добре',
  be: 'і ў у не на што з ён як гэта па але я да за а то усё яна так яго ад аб жа быў для бы мы ты вы яны або яе іх пры таксама была было былі які якія',
  bg: 'и в на не се да от за са е с по но като че той тя това аз ти ние вие те или си от към при го му ги през беше бе които който която ще също след ми може ви как я би до без им нас вас себе ако няма какво защо много тук там сега само нещо добре този тази тези имам искам трябва',
  mk: 'и во на не се да од за е со по но како дека тој таа тоа јас ти ние вие тие или си кон при го му ги преку беше кои кој која ќе исто меѓу а ја ме ни би само што ова оваа овој оној сум сме сте има нема нè сè може треба кога каде сите многу еден една едно односно според биле била било бил своја своите неговата негов поради додека потоа помеѓу кое бидејќи затоа сега уште веќе дали ако до без над под околу низ',
  sr: 'и у на не се да од за су је са с по али као то он она ја ти ми ви они или што из до није би ће који која које био била а о ли си сте смо сам га ме ју јој му их им нам вам нас вас шта како кад када где само још већ јер ако па после пре код уз између током према због свој своје своју његов његова његове њен њена бити било били биле буде нема овај ова ово тај та те неки све сви један једна једно међу нисам немам имам веома врло може треба чији којој којем којим којих',
  el: 'ο η το οι τα του της των τον την και να είναι δεν με σε από για που ότι θα στο στη στην στον στα στις ένα μια ένας τους τις αυτό αλλά ως μας μου σου κατά ή',
};

const FUNCTION_WORDS = new Map(Object.entries(lists).map(([language, words]) => [language, new Set(words.split(' '))]));

/** The letters of each language. Others are only found in names and foreign words. */
const ALPHABETS: Readonly<Record<string, string>> = {
  en: 'a-z', de: 'a-zäöüß', nl: 'a-zéëïöüèêó', af: 'a-zéëïôûêè', fr: 'a-zàâæçéèêëîïôœùûüÿ', es: 'a-záéíñóúü', pt: 'a-zàáâãçéêíóôõúü', it: 'a-zàèéìíîòóùú',
  sv: 'a-zåäöé', da: 'a-zæøåé', no: 'a-zæøåéòôó', pl: 'a-ząćęłńóśźż', cs: 'a-záčďéěíňóřšťúůýž', sk: 'a-záäčďéíĺľňóôŕšťúýž', hu: 'a-záéíóöőúüű', fi: 'a-zäöåšž',
  tr: 'a-zçğıöşüâîû\u0307', ro: 'a-zăâîșțşţ', hr: 'a-zčćđšž', sl: 'a-zčšž', ca: 'a-zàçèéíïòóúü·', id: 'a-z', et: 'a-zäõöüšž', lt: 'a-ząčęėįšųūž', la: 'a-zæœāēīōū',
  ru: 'а-яё', uk: 'а-щьюяєіїґ', be: 'а-зй-шы-яёіў', bg: 'а-ъьюяѝ', mk: 'а-ик-шѓѕјљњќџѐѝè', sr: 'а-ик-шђјљњћџ', el: 'α-ωάέήίόύώϊϋΐΰ',
};
const LETTERS = new Map(Object.entries(ALPHABETS).map(([language, letters]) => [language, new RegExp(`^[${letters}']+$`, 'u')]));

/** Function words elsewhere that are names or other words here, such as "Health care" and "Bio". One alone does not make a sentence foreign. */
const ALSO_HERE: Readonly<Record<string, ReadonlySet<string>>> = {
  en: new Set('pro sin volt mint ben biz ya mai care bio sam pa hi dan bet jo ex mis pat ali man am son men die war met till er plus al'.split(' ')),
  de: new Set('volt ben mai bio ali dan dia hi ex oma'.split(' ')),
  it: new Set('so po uno sa ben pero mille bei'.split(' ')),
  es: new Set('dos va ir mis van da mas dar di come sal ex ja as vi'.split(' ')),
  fr: new Set('va dit ta mis hier ben an long dos con ha bu van ca ni s'.split(' ')),
  pt: new Set('ir dia ei dar vi for ali vir si ama us time sul la má van los ha és sono sal man ar lei som par come in der go u he more bi'.split(' ')),
  nl: new Set('man o pas mis los per werden sam pa he ter men oma a been la hi el on tak ella'.split(' ')),
  pl: new Set('jako wie sie we och da s pa and de um nos but'.split(' ')),
  cs: new Set('jo ti no my den ses dal pan ni um and och au nos'.split(' ')),
  hu: new Set('mit most nos ad al ti s'.split(' ')),
  ru: new Set('те той яна после под где го над через е ни сам ли код нам ти'.split(' ')),
  uk: new Set('мне но его от к те над буде сам'.split(' ')),
  fi: new Set('n o a sua'.split(' ')),
  tr: new Set('son iki a in et e para al an un ha kes on at ses ek kan el la den u be le ta dans te der bil er van'.split(' ')),
  bg: new Set('а о й все била у то що та кои из кон има под една над според бил поради едно своите неговата негов после сам'.split(' ')),
  mk: new Set('им па после те ли она свој били сам'.split(' ')),
  sr: new Set('под има без при односно над много е ни овој низ себе кога'.split(' ')),
  ro: new Set('e ar meu in ta dat jos i as las an pa ci pat plus n tem des bei est me han mit lei'.split(' ')),
  sk: new Set('no ich on sem ne ta i u och von'.split(' ')),
  hr: new Set('me pa on no ma par van sin jest ha e k kim um dat nad bol mir para kaj at dal co'.split(' ')),
  ca: new Set('van era entre se on des sobre dos ja si any qui dia lo ella los e est ben pas mai ni di et to du son can dit em te meu na esta me vi ve pro nos fra da aus o li sa ha mes sol cap tal bon nit pot'.split(' ')),
  id: new Set('sana kan para i si to um bu no bila ha man bola hi on kim up ma yo as na tu but se n ve pas ki po her era bin ta sal'.split(' ')),
  no: new Set('sin under over da to der ut ha a mai dem and in ta kun per se her én ett e by ti si ser di ni an din tak be do sy mit'.split(' ')),
  sv: new Set('a se ser dig er my jo bi under sin in ut ha del e alla ca per son når dem nu ta par hem just ben tak må era by an'.split(' ')),
};

/** A single consonant is mostly a name or a sign, as in "Vitamin K" and "Arsenal v Chelsea", although a few languages have such words. */
const isSign = (word: string): boolean => /^[^aeiouyаеиоуыэюяіаεηιουω]$/u.test(word);

/** The ending of a number is no word: "1930-е" has nothing to do with the Bulgarian "е", nor the French "6e" with a Portuguese one. */
const ENDING = /\d+-?\p{L}+/gu;

/** The short word in front of an apostrophe: "l'" in "l'amico". */
const elided = (word: string): string => word.slice(0, word.indexOf("'") + 1);
/** How many of the words are in one list, and not in another. */
const only = (words: readonly string[], one: ReadonlySet<string>, other: ReadonlySet<string>): number =>
  words.filter((w) => (one.has(w) && !other.has(w)) || (w.includes("'") && !one.has(w) && !other.has(w) && one.has(elided(w)) && !other.has(elided(w)))).length;

export type Verdict = 'yes' | 'no' | 'unsure';

/** Judges whether one sentence is in a language, on its own. Short or name-heavy ones come out "unsure". */
export function judgeSentence(sentence: string, language: string): Verdict {
  const words = lower(sentence.normalize('NFC').replaceAll(STRESS_MARK, '').replaceAll(ENDING, '')).replaceAll(/[’ʼ]/g, "'").match(/\p{L}+(?:'\p{L}+)*/gu) ?? [];
  if (words.length === 0) return 'unsure';

  const foreignTo = (id: string): number => words.filter((w) => !LETTERS.get(id)!.test(w)).length;
  const foreign = foreignTo(language);
  if (foreign / words.length > 0.3) return 'no';

  const own = FUNCTION_WORDS.get(language)!;
  const known = words.filter((w) => own.has(w) || own.has(elided(w))).length;
  const share = known / words.length;
  let clear = known >= 2 && share >= 0.1;
  for (const [id, rival] of FUNCTION_WORDS) {
    // A single word may be a name.
    if (id === language || foreignTo(id) > foreign + 1) continue;
    // Words both languages have, such as "a" or "on", say nothing about which one it is.
    const [forOwn, forRival] = [only(words, own, rival), only(words, rival, own)];
    if (forRival > forOwn && !(forRival === 1 && words.some((w) => rival.has(w) && (isSign(w) || ALSO_HERE[language]?.has(w))))) return 'no';
    const needed = forRival === 0 ? 1 : Math.max(2, forRival * 1.5);
    // Languages with many endings have few such words, which will do if no other language could be meant.
    if (forOwn < needed || (forRival > 0 && share < 0.2)) clear = false;
  }
  return clear ? 'yes' : 'unsure';
}

/**
 * Tells for each sentence of a block which of the given languages it is in, if any. An unsure
 * sentence only counts as one next to a sentence in it, or when the page itself declares it.
 */
export function judgeBlock<L extends string>(sentences: readonly string[], languages: readonly L[], declared: string | null): (L | null)[] {
  const judged = languages.map((language) => {
    const verdicts = sentences.map((sentence) => judgeSentence(sentence, language));
    const count = (wanted: Verdict): number => verdicts.filter((verdict) => verdict === wanted).length;
    const lean = count('yes') > count('no') || (declared === language && count('no') === 0);
    return { language, verdicts, lean };
  });
  // A sentence that is clearly in one language is clearly not in any other, so the order only matters where all are unsure.
  return sentences.map((_, i) => (judged.find(({ verdicts }) => verdicts[i] === 'yes')
    ?? judged.find(({ verdicts, lean }) => verdicts[i] === 'unsure' && lean))?.language ?? null);
}
