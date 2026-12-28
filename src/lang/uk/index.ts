import { commonRules } from '../common.ts';
import { STRESS_MARK } from '../words.ts';

export const ukrainian = commonRules({ letters: `А-ЩЬЮЯЄІЇҐа-щьюяєіїґ${STRESS_MARK}`, shortened: 'акад англ бл буд вид вул гр грец див дол ім ін кін крб лат млн млрд нар напр нім обл пер пл пол пор пр прим проф рис рр рос св ст стор сс таб тел тис укр фр хв шт' });
