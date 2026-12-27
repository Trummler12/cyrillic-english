// Function words make up about half of running text and differ sharply between
// languages, so short lists of them tell sentences apart without a model.
const lists: Record<string, string> = {
  en: "a the of and to in is was that for it with as his he be on by at have are not this but had they you which from she or an were we their been has when who will more no if out so what up its about into than them can only other time some could these two may then do any my now such like our over me even most after also did many before must through years where much your way down should because each just those how too good very make world still see own work long here get both between life being under never day same another know while last might us great year off come since against go came right used take three i i'm it's don't didn't doesn't isn't i've you're he's she's that's there's can't won't let's",
  de: 'der die das und ist nicht ein eine einen einem einer zu den dem des mit auf für von im sich auch es ich du er sie wir ihr war sind hat haben wird werden als wie bei nach aus nur noch aber oder wenn dass kann mein dein sein hast bin was wo hier so in an am um man mir mich',
  nl: 'de of het een en van is dat niet te zijn op aan met voor er maar om hem ze hij ik je was in die ook als wat bij naar uit nog wel geen heeft hebben deze dit mijn jij wij we kan',
  af: 'die nie het en van is in n vir te sy hy ek jy ons hulle wat met op aan was om dit sal kan my moet',
  fr: "le la les de des du et est un une que qui dans pour pas sur au aux il elle je tu nous vous ce cette ces se sa son ses ne en avec par plus sont a ont été mais ou où c'est j'ai qu'il d'un d'une l'a n'est mon ma mes on",
  es: 'el he a la los las de del y es un una que en por para con no se su sus lo al como más pero este esta yo tú él ella ha han son está fue muy me mi te le qué si',
  pt: 'o a os as de do da dos das e é um uma que em no na nos nas por para com não se seu sua mais mas como eu ele ela você está foi são muito me meu minha isso tem',
  it: 'il lo la i gli le di del della dei e è un una che in per con non si su al alla da come più ma questo questa io tu lui lei sono ha ho hanno era mi ti ci se mio mia',
  sv: 'och att det som en ett på är av för med den till inte har de jag han hon vi du om var men sig från så kan när man ska min mig i',
  da: 'og at det som en et på er af for med den til ikke har de jeg han hun vi du om var men sig fra så kan når man skal min mig i',
  no: 'og at det som en et på er av for med den til ikke har de jeg han hun vi du om var men seg fra så kan når man skal min meg i ei hva',
  pl: 'i to a go by w na z się nie to do że jest o jak po co za od tak dla był ma są ale czy mnie mi ja ty on ona już tylko przez',
};

const FUNCTION_WORDS = new Map(Object.entries(lists).map(([language, words]) => [language, new Set(words.split(' '))]));

/** Letters of the languages that make do with few. Others may have any Latin letter. */
const LETTERS: Readonly<Record<string, RegExp>> = {
  en: /^[a-z']+$/,
  de: /^[a-zäöüß']+$/,
};
const LATIN = /^[\p{Script=Latin}']+$/u;

export type Verdict = 'yes' | 'no' | 'unsure';

/** Judges whether one sentence is in a language, on its own. Short or name-heavy ones come out "unsure". */
export function judgeSentence(sentence: string, language: string): Verdict {
  const words = sentence.toLowerCase().replaceAll('’', "'").match(/\p{L}+(?:'\p{L}+)*/gu) ?? [];
  if (words.length === 0) return 'unsure';

  const letters = LETTERS[language] ?? LATIN;
  const foreign = words.filter((w) => !letters.test(w)).length;
  if (foreign / words.length > 0.3) return 'no';

  const own = FUNCTION_WORDS.get(language)!;
  const known = words.filter((w) => own.has(w)).length;
  let clear = known >= 2 && known / words.length >= 0.2;
  for (const [id, rival] of FUNCTION_WORDS) {
    if (id === language) continue;
    // Words both languages have, such as "a" or "on", say nothing about which one it is.
    const forOwn = words.filter((w) => own.has(w) && !rival.has(w)).length;
    const forRival = words.filter((w) => rival.has(w) && !own.has(w)).length;
    if (forRival > forOwn) return 'no';
    const needed = forRival === 0 ? 1 : Math.max(2, forRival * 1.5);
    if (forOwn < needed) clear = false;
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
