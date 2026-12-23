// Function words make up about half of running text and differ sharply between
// languages, so short lists of them tell sentences apart without a model.
const lists: Record<string, string> = {
  en: "the of and to in is was that for it with as his he be on by at have are not this but had they you which from she or an were we their been has when who will more no if out so what up its about into than them can only other time some could these two may then do any my now such like our over me even most after also did many before must through years where much your way down should because each just those how too good very make world still see own work long here get both between life being under never day same another know while last might us great year off come since against go came right used take three i i'm it's don't didn't doesn't isn't i've you're he's she's that's there's can't won't let's",
  de: 'der die das und ist nicht ein eine einen einem einer zu den dem des mit auf für von im sich auch es ich du er sie wir ihr war sind hat haben wird werden als wie bei nach aus nur noch aber oder wenn dass kann mein dein sein hast bin was wo hier so in an am um man mir mich',
  nl: 'de het een en van is dat niet te zijn op aan met voor er maar om hem ze hij ik je was in die ook als wat bij naar uit nog wel geen heeft hebben deze dit mijn jij wij we kan',
  af: 'die nie het en van is in n vir te sy hy ek jy ons hulle wat met op aan was om dit sal kan my moet',
  fr: "le la les de des du et est un une que qui dans pour pas sur au aux il elle je tu nous vous ce cette ces se sa son ses ne en avec par plus sont a ont été mais ou où c'est j'ai qu'il d'un d'une l'a n'est mon ma mes on",
  es: 'el la los las de del y es un una que en por para con no se su sus lo al como más pero este esta yo tú él ella ha han son está fue muy me mi te le qué si',
  pt: 'o a os as de do da dos das e é um uma que em no na nos nas por para com não se seu sua mais mas como eu ele ela você está foi são muito me meu minha isso tem',
  it: 'il lo la i gli le di del della dei e è un una che in per con non si su al alla da come più ma questo questa io tu lui lei sono ha ho hanno era mi ti ci se mio mia',
  sv: 'och att det som en ett på är av för med den till inte har de jag han hon vi du om var men sig från så kan när man ska min mig i',
  da: 'og at det som en et på er af for med den til ikke har de jeg han hun vi du om var men sig fra så kan når man skal min mig i',
  no: 'og at det som en et på er av for med den til ikke har de jeg han hun vi du om var men seg fra så kan når man skal min meg i ei hva',
  pl: 'i w na z się nie to do że jest o jak po co za od tak dla był ma są ale czy mnie mi ja ty on ona już tylko przez',
};

const LANGUAGES = Object.entries(lists).map(([id, words]) => ({ id, words: new Set(words.split(' ')) }));

export type Verdict = 'english' | 'other' | 'unsure';

/** Judges one sentence on its own. Short or name-heavy ones come out "unsure". */
export function judgeSentence(sentence: string): Verdict {
  const words = sentence.toLowerCase().replaceAll('’', "'").match(/\p{L}+(?:'\p{L}+)*/gu) ?? [];
  if (words.length === 0) return 'unsure';

  const foreign = words.filter((w) => /[^a-z']/.test(w)).length;
  if (foreign / words.length > 0.3) return 'other';

  let english = 0;
  let rival = 0;
  for (const { id, words: known } of LANGUAGES) {
    const hits = words.filter((w) => known.has(w)).length;
    if (id === 'en') english = hits;
    else rival = Math.max(rival, hits);
  }

  if (rival > english) return 'other';
  if (english >= 2 && english >= rival * 1.5 && english / words.length >= 0.2) return 'english';
  return 'unsure';
}

/**
 * Judges the sentences of one block. An unsure sentence counts as English only
 * next to an English one, or when the page itself declares English.
 */
export function judgeBlock(sentences: readonly string[], declaredEnglish: boolean): boolean[] {
  const verdicts = sentences.map(judgeSentence);
  const english = verdicts.filter((v) => v === 'english').length;
  const other = verdicts.filter((v) => v === 'other').length;
  const lean = english > other || (declaredEnglish && other === 0);
  return verdicts.map((v) => v === 'english' || (v === 'unsure' && lean));
}
