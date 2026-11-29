import { byId, formulas, slug } from './catalog.js';
import { readPercentileRoll, rollDie } from '../teszt/dice.js';

// Alapkönyv 152. oldal, Smaragd Tábla.
const emerald = [
  [85,25,5,3,3,3,3,1,1,1,0,0],
  [90,85,25,3,3,3,3,1,1,1,0,0],
  [90,90,85,20,3,3,3,1,1,1,0,0],
  [96,96,96,90,35,5,5,4,4,4,1,1],
  [96,96,96,95,90,35,5,4,4,4,1,1],
  [96,96,96,95,95,90,35,4,4,4,1,1],
  [96,96,96,95,95,95,90,30,4,4,1,1],
  [99,99,99,97,97,97,97,95,55,15,5,1],
  [99,99,99,97,97,97,97,96,95,55,15,5],
  [99,99,99,97,97,97,97,96,96,95,65,25],
];

export const targetNumber = (level, difficulty) => emerald[level - 1]?.[difficulty - 1] ?? null;
export const rituals = [[0, 'Rituálé nélkül'], [3, '10 perc'], [5, '1 óra'], [10, '1 nap'], [30, '1 hónap'], [50, '1 év'], [70, '10 év'], [90, '100 év']];

export function castingTarget(character, difficulty, ritual = 0, disruption = 0) {
  const base = targetNumber(character.path === 'sacred' ? character.devotion : character.academicLevel, difficulty);
  return base === null ? null : Math.min(99, Math.max(0, base + Number(ritual) - Number(disruption)));
}

const number = (key, label, min = 1, max) => ({ key, label, min, max });
const choice = (key, label, options) => ({ key, label, options });
const extension = (label, base, step, unit) => ({
  inputs: [number('extra', label, 0)],
  apply: ({ extra }) => ({ ep: base + extra * step, duration: unit(extra) }),
});
const soulDurations = ['1 óra', '10 óra', '1 nap', '1 hét', '1 hónap', '1 év', '10 év', '100 év', '1000 év', 'végleges'];
const poisons = { Sebzés: 5, Émelygés: 2, Kábulat: 5, Bódulat: 8, Gyengeség: 8, Rosszullét: 12, Görcs: 15 };
const curses = formulas.filter(spell => spell.group === 'rontásmágia' && !['rontó szem', 'végső búcsú'].includes(spell.name.toLowerCase()));
const dice = (count, sides) => ({ count, sides });
const options = {
  'lelek-megkotese': {
    inputs: [choice('level', 'A kötés hatóideje', soulDurations.map((label, i) => [i + 1, label]))],
    apply: ({ level }) => ({ ep: 10 * level, fp: 10 * level, difficulty: +level, duration: soulDurations[level - 1] }),
  },
  'beszed-lelekkel': {
    inputs: [choice('factor', 'Hatóidő', [1, 2, 4, 8, 16].map(n => [n, `${10 * n} szegmens`]))],
    apply: ({ factor }) => ({ fp: 5 * factor, duration: `${10 * factor} szegmens` }),
  },
  'test-mozgatasa': {
    inputs: [number('segments', 'Fenntartás (szegmens)')],
    apply: ({ segments }) => ({ ep: segments, fp: dice(Math.floor(segments / 10), 6), duration: `${segments} szegmens` }),
  },
  'demon-furkeszese': {
    inputs: [number('segments', 'Fenntartás (szegmens)')],
    apply: ({ segments }) => ({ ep: segments, fp: segments, duration: `${segments} szegmens` }),
  },
  'alvadasgatlas': {
    inputs: [number('days', 'Hatóidő (nap)')],
    apply: ({ days }) => ({ ep: days, fp: 10 * days, duration: `${days} nap` }),
  },
  'verfakasztas': {
    inputs: [number('count', 'Sebző kockák (d6)', 1, 10)],
    apply: ({ count }) => ({ ep: 3 * count, fp: count, difficulty: count === 1 ? 4 : 5, effect: `${count}d6 Fp sebzés` }),
  },
  'verlaz': {
    inputs: [number('level', 'Kezdő betegségszint', 5, 7)],
    apply: ({ level }) => ({ difficulty: level, fp: 30 * (level - 4), power: level * 10, effect: `${level}. szintű betegség` }),
  },
  'verfertezes': {
    inputs: [number('level', 'Kezdő betegségszint', 5, 10)],
    apply: ({ level }) => ({ ep: 35 + 15 * (level - 5), fp: 15 + 10 * (level - 5), power: 20 + 10 * (level - 5), difficulty: level, effect: `${level}. szintű véletlen betegség` }),
  },
  'verszivas': {
    inputs: [number('volume', 'Friss vér (dl)')],
    apply: ({ volume }) => ({ ep: 10 * volume, fp: dice(volume, 6), source: 'target' }),
  },
  'veradas': {
    inputs: [number('volume', 'Saját friss vér (dl)')],
    apply: ({ volume }) => ({ ep: 15 * volume, fp: dice(volume, 10), source: 'self' }),
  },
  'mergezo-erintes': {
    inputs: [number('blocks', 'Hatóidő (50 szegmens)')],
    apply: ({ blocks }) => ({ ep: 5 * blocks, duration: `${50 * blocks} szegmens` }),
  },
  'meregimmunitas': extension('További percek', 20, 10, extra => `${2 + extra} perc`),
  'mergezo-lehelet': {
    inputs: [number('level', 'Méregszint')],
    apply: ({ level }) => ({ ep: 16 + 4 * (level - 1), effect: `${level}. szintű légméreg, kábultság ${level} percig.` }),
  },
  'meregge-alakitas': {
    inputs: [
      choice('poison', 'Méreg hatása', Object.keys(poisons).map(type => [type, type])),
      number('level', 'Méregszint'),
      choice('lasting', 'Hatóidő', [['no', '30 perc'], ['yes', 'Maradandó']]),
    ],
    apply: ({ poison, level, lasting }) => ({
      ep: poisons[poison] * level, difficulty: 2 + level, fp: lasting === 'yes' ? 30 : 10,
      duration: lasting === 'yes' ? 'maradandó' : '30 perc', effect: `${poison}, ${level}. szint`,
    }),
  },
  'eletero-tolvajlas': {
    inputs: [number('increments', 'További 2 Fp elszívása', 0)],
    apply: ({ increments }) => ({ ep: 10 + 4 * increments, effect: `${2 + 2 * increments} Fp elszívása, ebből ${1 + increments} Fp regeneráció találat esetén.` }),
  },
  'eletero-csatorna': extension('További 10 szegmensek', 20, 4, extra => `${50 + 10 * extra} szegmens`),
  'testmeleg': extension('További napok', 25, 10, extra => `${3 + extra} nap`),
  'tulvilagi-forgeteg': extension('További 10 szegmensek', 60, 20, extra => `${100 + 10 * extra} szegmens`),
  'csontpajzs': {
    inputs: [number('extra', 'További 20 szegmensek', 0), number('bones', 'Csontok száma', 12, 40)],
    apply: ({ extra, bones }) => ({
      ep: 20 + 6 * extra, duration: `${40 + 20 * extra} szegmens`,
      effect: `+${Math.floor(bones / 12)} páncélszint, +${2 * Math.floor(bones / 12)} lövedékvédelem, ${Math.floor(bones / 12)}d6 Fp a leírás szerinti érintkezéskor.`,
    }),
  },
  'verforralas': extension('További 10 szegmensek', 60, 10, extra => `${10 + 10 * extra} szegmens`),
  'savas-ver': {
    inputs: [number('blocks', 'Hatóidő (10 szegmens)', 1, 10)],
    apply: ({ blocks }) => ({
      ep: blocks, duration: `${10 * blocks} szegmens`,
      effect: blocks > 7 ? `A 70. szegmens után ${blocks - 7}d10 további saját Fp-veszteség az elvérzés miatt.` : '',
    }),
  },
  'vegso-bucsu': {
    inputs: [],
    apply: (_, character) => ({ fp: character.fp, source: 'self', effect: 'A varázshasználó halála. Esszenciavihar: 1 nap, 1 km.' }),
  },
  'zhar-dakk-csontvazai': {
    inputs: [number('count', 'Csontvázak száma')],
    apply: ({ count }) => ({ ep: 15 * count, fp: count, source: 'self', effect: `${count} csontváz korlátozott irányítása.` }),
  },
  'beszed-a-halott-novenyekkel': {
    inputs: [number('count', 'Kérdések száma')],
    apply: ({ count }) => ({ ep: 20 * count, effect: `Legfeljebb ${count} kérdés.` }),
  },
  'ronto-szem': {
    inputs: [choice('curse', 'Beépített rontás', curses.map(spell => [slug(spell), spell.name]))],
    apply: (values, character) => {
      const curse = byId.get(values.curse);
      const inner = quote(curse, values.inner, character);
      return { ep: 30 + inner.ep, fp: 5 + inner.fp, externalLimit: inner.source === 'mixed' ? 5 + inner.fp : 5, embedded: { name: curse.name, ...inner }, effect: curse.name };
    },
  },
};

export const parameterFields = spell => options[slug(spell)]?.inputs ?? [];
export const parameterDefaults = spell => Object.fromEntries(parameterFields(spell).map(field => [field.key, field.options?.[0][0] ?? field.min]));
export const fpLabel = fp => typeof fp === 'object' ? (fp.count ? `${fp.count}d${fp.sides}` : '0') : String(fp);
export const epLabel = ep => ep.kind === 'fixed' ? ep.amount : ep.kind === 'perUnit' ? `${ep.amount} / ${ep.unit}` : ep.label;

export function quote(spell, values = {}, character = {}) {
  const normalized = { ...parameterDefaults(spell), ...values };
  for (const field of parameterFields(spell)) {
    if (field.options) {
      const option = field.options.find(([value]) => String(value) === String(normalized[field.key]));
      if (!option) throw new RangeError(field.label);
      normalized[field.key] = option[0];
    } else {
      const value = Number(normalized[field.key]);
      if (!Number.isSafeInteger(value) || value < field.min || value > (field.max ?? 1000000)) throw new RangeError(field.label);
      normalized[field.key] = value;
    }
  }
  const cost = {
    ep: spell.ep.amount ?? 0,
    fp: Number.parseInt(spell.fp, 10),
    difficulty: Number.parseInt(spell.difficulty, 10),
    duration: spell.duration,
    power: spell.power,
    source: /saját/i.test(String(spell.fp)) ? 'self' : 'mixed',
    effect: '',
    ...options[slug(spell)]?.apply(normalized, character),
  };
  if (/maradandóan/.test(String(spell.fp))) cost.source = 'permanent';
  if (slug(spell) === 'demonkapu') {
    cost.source = 'mixed';
    cost.effect = 'A varázshasználó halála a formula része.';
  }
  if (slug(spell) === 'gonoszsag-meghivasa') cost.effect = 'A varázshasználó többé nem irányítható játékos karakterként.';
  return cost;
}

export const freshCharacter = () => ({
  ep: 170, maxEp: 170, fp: 220, maxFp: 220, shield: 35, release: 10, academicLevel: 8,
  devotion: 7, diabolika: 3, path: 'academic', km: false, deity: 'Yvorl', enabled: true,
  known: formulas.filter(spell => !spell.evilPrayer).map(slug), prepared: [], log: [],
});

export const releaseLimit = character => Math.floor(character.maxEp * character.release / 10);
export const knownSpell = (character, spell) => character.path === 'sacred' ? character.enabled : character.known.includes(slug(spell));

export function castBlock(character, spell, cost, external = 0) {
  if (!character.enabled || !knownSpell(character, spell)) return 'A karakter nem jogosult erre a formulára.';
  if (character.path === 'sacred' ? !character.devotion : !character.academicLevel) return 'Ehhez a mágiaúthoz szükséges az elhivatottság vagy a mágiahasználat.';
  if (!character.release && cost.ep > 0) return 'Esszencia-felszabadítás jártasság szükséges.';
  if (spell.requiredSkill && !character.diabolika) return 'A formula Diabolika jártasságot igényel.';
  if (spell.evilPrayer && character.path !== 'sacred') return 'A formula gonosz istent követő pap varázslatkérő imájába épül.';
  if (cost.ep > character.ep) return 'Nincs elegendő aktív Ep.';
  if (character.path === 'sacred' && cost.ep > releaseLimit(character)) return 'A formula túllépi a felszabadítható Ep-t.';
  if (cost.source !== 'mixed' && external > 0) return 'A formula erre az Fp-forrásra kötött.';
  const maximumFp = typeof cost.fp === 'object' ? cost.fp.count * cost.fp.sides : cost.fp;
  if (external > (cost.externalLimit ?? maximumFp)) return 'A külső Fp meghaladja a formula költségét.';
  if (cost.source !== 'target' && maximumFp - external > character.fp) return 'Nincs elegendő saját Fp.';
  return '';
}

export function settle(character, spell, cost, input, random = Math.random) {
  if (!input.id || character.log.some(entry => entry.id === input.id)) return null;
  const external = Number(input.external || 0);
  if (!Number.isSafeInteger(external) || external < 0 || (external && !input.contact)) throw new Error('A felszabadított Fp forrását meg kell erősíteni.');
  const blocked = castBlock(character, spell, cost, external);
  if (blocked) throw new Error(blocked);

  const key = slug(spell);
  const preparedIndex = character.path === 'academic' ? -1 : character.prepared.findIndex(item => item.key === key && item.ep === cost.ep && item.options === input.options);
  if (character.path === 'sacred' && !spell.evilPrayer && preparedIndex < 0) throw new Error('Ezt a formulát előbb imában kell kérni.');
  const ritual = Number(input.ritual ?? 0);
  const disruption = Number(input.disruption ?? 0);
  if (!rituals.some(([value]) => value === ritual) || !Number.isInteger(disruption) || disruption < 0 || disruption > 99 || (disruption > 0 && !character.km)) {
    throw new Error('A célszámmódosítás érvénytelen.');
  }
  const target = castingTarget(character, cost.difficulty, ritual, disruption);
  const overflow = cost.ep > releaseLimit(character);
  if (overflow && !input.overflow) throw new Error('A túlcsordulás jóváhagyása szükséges.');
  if (input.mode === 'none' && (!character.km || overflow)) throw new Error('A dobás nélküli elbíráláshoz KM-jogosultság szükséges.');
  if (input.mode === 'interrupt') {
    const event = {
      id: input.id, key, name: spell.name, success: false, interrupted: true, roll: null, target,
      embeddedRoll: null, ep: cost.ep, ownFp: 0, externalFp: 0, pending: false,
      path: character.path, at: new Date().toISOString(),
    };
    return {
      ...character, ep: character.ep - cost.ep, log: [event, ...character.log],
      prepared: character.prepared.filter((_, index) => index !== preparedIndex),
    };
  }
  const roll = input.mode === 'none' ? null : input.mode === 'manual' ? readPercentileRoll(input.roll) : rollDie(100, random);
  if (Number.isNaN(roll)) throw new Error('A dobás 01–99 vagy 00 (100) lehet.');
  if (target === null && input.mode !== 'none') throw new Error('A nehézség kívül esik a Smaragd Táblán. KM-döntés szükséges.');

  const embeddedTarget = cost.embedded ? castingTarget(character, cost.embedded.difficulty, 0, disruption) : null;
  const embeddedRoll = !cost.embedded || roll === null ? null : input.mode === 'manual' ? readPercentileRoll(input.embeddedRoll) : rollDie(100, random);
  if (Number.isNaN(embeddedRoll)) throw new Error('A beépített rontás külön dobását add meg.');
  const primarySuccess = roll === null ? input.decision === 'success' : roll !== 100 && roll <= target;
  const embeddedSuccess = embeddedRoll === null || (embeddedRoll !== 100 && embeddedRoll <= embeddedTarget);
  const success = primarySuccess && embeddedSuccess;
  const critical = roll === 100 || embeddedRoll === 100 ? 'Fatális rontás'
    : (primarySuccess && roll === 1 && target > 1) || (embeddedRoll === 1 && embeddedTarget > 1) ? 'Abszolút siker' : '';
  const backlash = roll !== null && (roll - target >= 30 || (embeddedRoll !== null && embeddedRoll - embeddedTarget >= 30));
  const fp = primarySuccess ? (typeof cost.fp === 'object'
    ? Array.from({ length: cost.fp.count }, () => rollDie(cost.fp.sides, random)).reduce((sum, value) => sum + value, 0)
    : cost.fp) : 0;
  const personal = cost.source === 'target' ? 0 : Math.max(0, fp - external);
  if (personal > character.fp) throw new Error('A kisorsolt Fp-igény meghaladja a rendelkezésre álló Fp-t. KM-elszámolás szükséges.');
  const overflowFp = overflow ? 2 * cost.ep : 0;
  const dead = success && ['demonkapu', 'vegso-bucsu'].includes(key);
  const duration = success && key === 'a-rothadas-paraja' ? `${10 * rollDie(6, random)} perc`
    : success && key === 'ronto-szem' ? `${rollDie(6, random)} perc` : cost.duration;
  const power = success && key === 'csontfuzes' ? 50 + Array.from({ length: 5 }, () => rollDie(10, random)).reduce((a, b) => a + b, 0) : cost.power;
  const pending = Boolean(critical || backlash || overflow || spell.requiredSkill || (success && ['demonkapu', 'vegso-bucsu', 'gonoszsag-meghivasa'].includes(key)));
  const event = {
    id: input.id, key, name: spell.name, success, roll, target, embeddedRoll, embeddedTarget, critical, backlash,
    overflow, ritual, disruption, ep: cost.ep, ownFp: personal, externalFp: fp - personal, overflowFp, duration,
    effect: cost.effect, power, pending, path: character.path, at: new Date().toISOString(),
  };
  return {
    ...character, ep: character.ep - cost.ep, fp: dead ? 0 : Math.max(0, character.fp - personal - overflowFp),
    enabled: character.enabled && !dead && !(success && key === 'gonoszsag-meghivasa'),
    maxFp: character.maxFp - (cost.source === 'permanent' ? personal : 0),
    prepared: character.prepared.filter((_, index) => index !== preparedIndex),
    log: [event, ...character.log],
  };
}
