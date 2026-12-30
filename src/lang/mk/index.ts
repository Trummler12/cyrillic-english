import { commonRules } from '../common.ts';
import { STRESS_MARK } from '../words.ts';

export const macedonian = commonRules({ letters: `А-ИК-ШЃЅЈЉЊЌЏЀЍа-ик-шѓѕјљњќџѐѝÈè${STRESS_MARK}`, shortened: 'акад англ бр бул в вид г гр д др ѓ инж ит итн ѕ кв км кн м мак мил мин млн млрд н нар обл пр проф реф с св сл ст стр т ул х ч чл' });
