import { commonRules } from '../common.ts';
import { STRESS_MARK } from '../words.ts';

export const russian = commonRules({ letters: `А-Яа-яЁё${STRESS_MARK}`, shortened: 'англ акад вв вып гг гор греч др им ин лат млн млрд нап нем обл ок пер пл пр прим проф руб рис род св см соч ср ст стр сов таб тел тр тт тыс ул франц экз яз' });
