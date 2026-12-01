import { byId, formulas, slug } from "./catalog.js";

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
