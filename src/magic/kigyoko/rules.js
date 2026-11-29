import { academicMagicTrial } from '../../magiaSzabalyok.js';
export { formulas } from './formulas.js';

const unitFields = {
  'ellenseg-erzekelese-erzekelhetetlen-ellenseg': ['20 szegmenses szakaszok'],
  'kozos-tudat': ['Résztvevők'],
  'felelem': ['Célpontok', 5],
  'felelemtol-vedo-varazs': ['Célpontok', 5],
  'alom': ['Célpontok', 3],
  'almot-hozo-kod': ['Köbméter'],
  'alyak-rozsaszirom-pecsetje': ['25 Ep-es adagok'],
  'alomuzes': ['Ébresztendő lények', 4],
  'bajolo-szem': ['Percek'],
  'mindent-lato-szem': ['Méterek'],
  'orok-feledes': ['Törlendő szegmensek', 30],
};
export const boostFields = { parancsvarazs: 2, felelem: 3, 'felelemtol-vedo-varazs': 2, alom: 2 };
export function parameters(spell) {
  return unitFields[spell.key];
}

export function quote(spell, input, level) {
  const { units = 1, boost = 1, reach = false, variant, source } = input;
  const field = parameters(spell);
  if (field && (!Number.isSafeInteger(units) || units < 1 || units > (field[1] ?? 1000000))) return null;
  if (![1,2,3].includes(boost) || boost > (boostFields[spell.key] ?? 1)) return null;
  const baseDifficulty = Number.parseInt(spell.difficulty, 10);
  let { power, duration, range, castTime } = spell;
  let difficulty = baseDifficulty;
  let ep = spell.ep.amount;
  switch (spell.key) {
    case 'hevito-ver': duration = 15 * level + ' szegmens'; break;
    case 'ellenseg-erzekelese-erzekelhetetlen-ellenseg': ep = 25 * units; duration = 20 * units + ' szegmens'; break;
    case 'kozos-tudat': ep = 20 * units; break;
    case 'parancsvarazs': ep = 15 * boost; power = 12 * boost; difficulty = boost === 2 ? 4 : 3; break;
    case 'felelem':
    case 'felelemtol-vedo-varazs': {
      if (units > 1 && boost > 1) return null;
      const fear = spell.key === 'felelem';
      ep = 15 * units * boost;
      power = (fear ? 12 : 15) * boost;
      difficulty = units === 1 ? 3 : fear ? 5 : 6;
      duration = fear ? 20 * level + ' szegmens' : '30 szegmens (a megelőző védelem leírása szerint 1 óra)';
      break;
    }
    case 'alom':
      ep = 20 * units * boost * (reach ? 2 : 1);
      power = 15 * boost;
      range = (reach ? 30 : 15) + ' méter';
      difficulty = units > 1 ? 6 : 4;
      break;
    case 'almot-hozo-kod': ep = 10 * units; break;
    case 'alyak-rozsaszirom-pecsetje':
      ep = 25 * units;
      duration = variant === 'throw' ? ep + ' perc' : units + ' nap';
      if (variant === 'throw') range = 'A szirom körüli 3 m sugarú gömb';
      break;
    case 'alomuzes':
      if (variant === 'magic' || variant === 'stasis' || variant === 'feign') {
        if (!source || ![source.ep, source.power, source.difficulty].every(val => Number.isSafeInteger(val) && val > 0) || source.difficulty > 12 || (variant === 'stasis' && units !== 1)) return null;
        ({ ep, power, difficulty } = source);
      } else {
        ep = 5; power = 3; difficulty = 1;
      }
      duration = variant === 'stasis' ? 'Ébredés 1 óra alatt' : variant === 'feign' ? 'Ébredés 2 perc alatt' : 'Ébredés 1 perc alatt';
      break;
    case 'bajolo-szem': ep = 15 + 5 * units; duration = units + ' perc'; castTime = '1 perc + 0,1 szegmens'; break;
    case 'parancsolo-szem': castTime = '15 perc + 0,1 szegmens'; break;
    case 'mindent-lato-szem': ep = 10 + 5 * units; castTime = ep / 5 + ' perc'; duration = ep * 2 + ' szegmens'; break;
    case 'orok-feledes': ep = 3 * units; break;
  }
  return { ep, difficulty, power, duration, range, castTime };
}

export function targetNumber(state, spell, difficulty, form) {
  const level = form === 'academic' ? state.level : state.devotion;
  // A közös függvényt tisztán a Smaragd Tábla olvasására használjuk.
  const { target } = academicMagicTrial({skills:{'Mágiahasználat (akadémikus)':level}}, {academicCodices:['Kígyókő']}, spell, difficulty);
  return target == null ? null : Math.max(0, Math.min(100, target + (form === 'academic' ? state.specialization : 0)));
}

export function percentile(roll, target) {
  if (roll === 100) return 'critical-failure';
  if (roll === 1 && target > 1) return 'critical-success';
  return roll <= target ? 'success' : 'failure';
}

export function resistance(shield, roll, power) {
  if (shield === null || (shield > 0 && (!Number.isInteger(roll) || roll < 1 || roll > 100))) return { outcome:'pending' };
  if (shield === 0) return { outcome:'affected', remaining:0 };
  if (roll === 1) return { outcome:'reflected', remaining:shield };
  if (roll === 100) return { outcome:'affected', remaining:0 };
  if (roll <= shield) return power > shield
    ? { outcome:'partial', remaining:0, residualPower:power - shield }
    : { outcome:'resisted', remaining:shield - power };
  return { outcome:'affected', remaining:shield };
}

export const initial = () => ({
  ep:120, release:120, essence:85, shield:62, level:8, devotion:7,
  patron:'KM által jóváhagyott tesztpapság', sacredAllowed:true, specialization:0,
  known:['official:hevito-ver','official:parancsvarazs','official:korkoros-latas','official:felelem','official:alom','official:kozos-tudat','official:tudatfurkeszes','official:hamis-emlek','official:almot-hozo-kod','official:ellenseg-erzekelese-erzekelhetetlen-ellenseg'],
  prayers:[], log:[], learning:{},
});

export const available = state => state.ep - state.prayers.reduce((sum, prayer) => sum + prayer.ep, 0);
export const prayerKey = entry => JSON.stringify([entry.spellId,entry.input ?? {}]);

export function transact(state, { type, entry, qualified, result }) {
  const overflow = type === 'cast' && entry.form === 'academic' && entry.overflow === true;
  if (!qualified || !Number.isSafeInteger(entry.ep) || entry.ep < 1 || (entry.ep > state.release && !overflow)) return state;
  if (state.log.some(row => row.id === entry.id)) return state;
  if (type === 'pray' && entry.form === 'sacred' && entry.ep <= available(state) && !state.prayers.some(row => row.id === entry.id)) {
    return { ...state, prayers:[...state.prayers,entry] };
  }
  if (type !== 'cast') return state;
  const prayer = entry.form === 'sacred' ? state.prayers.find(row => prayerKey(row) === prayerKey(entry) && row.ep === entry.ep) : null;
  if (entry.form === 'sacred' && !prayer) return state;
  if (entry.ep > available(state) + (prayer?.ep ?? 0)) return state;
  const next = { ...state, ep:state.ep - entry.ep, prayers:state.prayers.filter(row => row !== prayer), log:[{...entry,result},...state.log] };
  const practice = state.learning?.[entry.spellId];
  if (!entry.practice || !practice || result === 'pending' || result === 'interrupted') return next;
  const progress = result === 'success' || result === 'critical-success' ? practice.progress + 1 : 0;
  if (progress >= practice.needed) next.known = [...state.known,entry.spellId];
  next.learning = {...state.learning,[entry.spellId]:{...practice,progress}};
  return next;
}


export function backlash({ result, rolled, target, practice }) {
  return result === 'critical-failure' || (result === 'failure' && (practice || (rolled != null && rolled - target >= 30)));
}
