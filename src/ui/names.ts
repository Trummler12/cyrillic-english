import { translate } from './dom.ts';

export const languageName = (id: string): string => translate(`language_${id}`);
export const scriptName = (id: string): string => translate(`script_${id}`);
export const variantName = (variant: string): string => translate(`variant_${variant.replaceAll('-', '_')}`);
