import type { Language } from './catalog.ts';

/** The article about trees in the Wikipedia of each language: long running text without rare names, unlike the main page. */
const TREE: Record<Language, string> = {
  en: 'Tree',
  de: 'Baum',
  it: 'Albero',
  es: 'Árbol',
  fr: 'Arbre',
  pt: 'Árvore',
  nl: 'Boom (plant)',
  pl: 'Drzewo',
  cs: 'Strom',
  hu: 'Fa (botanika)',
  ru: 'Дерево',
  uk: 'Дерево',
  el: 'Δέντρο',
  fi: 'Puu',
  tr: 'Ağaç',
  bg: 'Дърво',
  ro: 'Arbore',
  sk: 'Strom',
  hr: 'Stablo',
  id: 'Pohon',
  ca: 'Arbre',
  sv: 'Träd',
  no: 'Tre',
  mk: 'Дрво (растение)',
  sr: 'Дрво',
};

export const examplePage = (language: string): string =>
  `https://${language}.wikipedia.org/wiki/${encodeURIComponent(TREE[language as Language].replaceAll(' ', '_'))}`;
