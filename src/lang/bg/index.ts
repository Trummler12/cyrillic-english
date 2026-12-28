import { commonRules } from '../common.ts';
import { STRESS_MARK } from '../words.ts';

export const bulgarian = commonRules({ letters: `А-ЪЬЮЯЍа-ъьюяѝ${STRESS_MARK}`, shortened: 'акад англ бул вж вкл г гр гр д др инж ок им кв км лат лв м мин млн млрд нар обл пр прибл проф р рус с св см срв стр т ул фр хил ч чл' });
