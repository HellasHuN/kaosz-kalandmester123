import { academicMagicTrial, magicLimits, readMagic, spellAccess } from '../magiaSzabalyok.js';
import { formulas } from './formulas.js';

export { formulas };
export const fixture = {
  name:'Kővéső Ardan', stats:[66,55,68,100,59], adjustments:[0,0,0,20,0],
  skills:{ 'Mágiahasználat (akadémikus)':10, 'Mágiaelmélet':10, 'Esszenciafelszabadítás':10,
    'Esszenciapajzs-aktivizálás':5, 'Elhivatottság*':8, 'Hitelmélet':8 },
};

export function createState() {
  return { activeEp:magicLimits(fixture).activeEp, known:formulas.filter(item => item.key !== 'ostest-fold').map(item => item.id),
    reserved:[], log:[], specialized:false, sacredAllowed:true };
}

export function resources(state) {
  const limits = magicLimits(fixture);
  return { ...limits, activeEp:state.activeEp, free:state.activeEp - reservedTotal(state) };
}

function reservedTotal(state) {
  return state.reserved.reduce((sum,item) => sum + item.calculation.ep,0)
    + state.log.filter(item => item.outcome === 'pending' && !item.ruling).reduce((sum,item) => sum + item.calculation.ep,0);
}

export function calculate(spell, params = {}, level) {
  const [ , min, maximum] = spell.parameter ?? [];
  const key = spell.key;
  const max = key === 'termekenyseg-termeketlenseg' ? level : maximum;
  const quantity = params.quantity ?? min;
  const validQuantity = Number.isSafeInteger(quantity) && quantity >= min && (max == null || quantity <= max);
  const area = params.recipient === 'area';
  const object = params.recipient === 'object';
  let { difficulty, duration, power, range } = spell;
  let ep = spell.ep.kind === 'fixed' ? spell.ep.amount : null;
  let detail = '';
  let breakdown = [];
  switch (key) {
    case 'kobor':
    case 'acelbor': {
      const rate = key === 'kobor' ? 10 : 20;
      ep = validQuantity ? rate * quantity : null;
      duration = validQuantity ? `${100 * quantity} szegmens` : duration;
      breakdown = [`${quantity} × ${rate} Ep`];
      break;
    }
    case 'agyagallatok':
      ep = params.extended ? 50 : 25;
      duration = params.extended ? '6 óra' : '3 óra';
      breakdown = params.extended ? ['Alap 25 Ep','Hosszabbítás +25 Ep'] : [];
      break;
    case 'granitokol':
      ep = validQuantity ? quantity : null;
      duration = validQuantity ? `${quantity * 4} szegmens` : duration;
      break;
    case 'hullocsillag':
    case 'lavabomba': {
      const rate = key === 'hullocsillag' ? 40 : 30;
      ep = validQuantity ? quantity * rate : null;
      breakdown = [`${quantity} × ${rate} Ep`];
      break;
    }
    case 'femtaszitas':
      ep = object ? (validQuantity ? quantity * 10 : null) : params.recipient === 'other'
        ? (Number.isSafeInteger(params.approvedEp) && params.approvedEp > 0 ? params.approvedEp : null) : 30;
      duration = `${20 * level} szegmens`;
      if (object) breakdown = [`${quantity} m² × 10 Ep`];
      break;
    case 'magnesvarazs':
      ep = validQuantity ? quantity : null;
      duration = `${20 * level} szegmens`;
      if (ep !== null) detail = `Vonzási sugár: ${(ep / 10).toLocaleString('hu')} m.`;
      break;
    case 'homokvihar':
      ep = validQuantity ? quantity : null;
      if (params.terrain === 'water') ep = null;
      if (ep !== null) detail = `${ep} m névleges átmérő. ${({desert:'Kétszeres erő.',sparse:'Fél hatás.'})[params.terrain] ?? ''}`;
      break;
    case 'meteoralak':
      duration = `${level} óra`;
      detail = `A kőalakban megtehető távolság összesen ${2 * level} km.`;
      break;
    case 'termekenyseg-termeketlenseg':
      difficulty = area ? 7 : 5;
      power = area ? 60 : 40;
      range = area ? 'zóna' : 'érintés';
      ep = area ? (validQuantity ? quantity * 20 : null) : 40;
      detail = params.reverse ? 'Terméketlenné tétel.' : 'Termékennyé tétel.';
      if (area) breakdown = [`${quantity} × 20 Ep (100 m² egységenként)`];
      break;
    case 'falerosites':
      ep = validQuantity ? 25 + 10 * (quantity - 1) : null;
      if (validQuantity) breakdown = ['Első m²: 25 Ep', `További felület: ${quantity - 1} × 10 Ep`];
      break;
    case 'ostest-fold':
      duration = `${100 * level} szegmens`;
      break;
  }
  if (!Number.isSafeInteger(ep)) ep = null;
  return { ep, difficulty, power, range, duration, detail, breakdown };
}

export function trial(state, spell, params, form) {
  const sacred = form === 'sacred';
  const level = fixture.skills[sacred ? 'Elhivatottság*' : 'Mágiahasználat (akadémikus)'];
  const calculation = calculate(spell,params,level);
  const magic = readMagic({ magic:{
    patron:'TESZT · KM által engedélyezett papság',
    sacredCodices:state.sacredAllowed ? ['Gránit'] : [],
    acquisitions:state.known.map(spellId => ({spellId,form:'academic'})),
  } });
  const access = spellAccess(fixture,magic,{...spell,difficulty:calculation.difficulty},form);
  const caster = sacred
    ? { ...fixture, skills:{ ...fixture.skills, 'Mágiahasználat (akadémikus)':level } }
    : fixture;
  const { target } = academicMagicTrial(caster,sacred ? readMagic({}) : magic,spell,calculation.difficulty);
  return { calculation, access, target, level, componentFree:state.specialized };
}

export function resolveRoll(roll,target) {
  if (!Number.isInteger(roll) || roll < 1 || roll > 100 || !Number.isInteger(target)) return null;
  if (roll === 100) return 'critical-failure';
  if (roll === 1 && target > 1) return 'critical-success';
  if (roll <= target) return 'success';
  return roll - target >= 30 ? 'backlash' : 'failure';
}

export function prepare(state, attempt) {
  const { spell, params, form, id, confirmed, gm } = attempt;
  const { calculation, access } = trial(state,spell,params,form);
  if (!id || form !== 'sacred' || !access.allowed || !confirmed
    || (params?.recipient === 'other' && !gm) || calculation.ep == null || calculation.ep > resources(state).release
    || calculation.ep > resources(state).free || state.reserved.some(item => item.id === id)
    || state.log.some(item => item.id === id)) return state;
  return { ...state, reserved:[...state.reserved,{ id, spellId:spell.id, params, calculation }] };
}

export function applyCast(state, attempt) {
  const { spell, form, id, params, mode, roll, confirmed, gm, reservationId } = attempt;
  if (!id || !confirmed || !['academic','sacred'].includes(form) || state.log.some(item => item.id === id)) return state;
  const sacred = form === 'sacred';
  const reservation = sacred ? state.reserved.find(item => item.id === (reservationId ?? id) && item.spellId === spell.id) : undefined;
  const actualParams = reservation ? reservation.params : params;
  const { calculation, access, target } = trial(state,spell,actualParams,form);
  if (!access.allowed || (sacred ? !reservation : !access.recorded)
    || (!sacred && actualParams?.recipient === 'other' && !gm) || calculation.ep == null
    || calculation.ep > resources(state).release || calculation.ep > resources(state).free + (reservation?.calculation.ep ?? 0)) return state;
  const outcome = mode === 'adjudicate' ? (gm ? 'pending' : null) : resolveRoll(roll,target);
  if (!outcome) return state;
  const ep = outcome === 'pending' ? 0 : calculation.ep;
  const entry = { id, spellId:spell.id, name:spell.name, form, mode, params:actualParams, calculation,
    roll:mode === 'adjudicate' ? null : roll, target, outcome, ep, at:new Date().toISOString() };
  return { ...state, activeEp:state.activeEp - ep, log:[entry,...state.log],
    reserved:state.reserved.filter(item => item.id !== reservation?.id) };
}

export function adjudicate(state,id,{outcome,note,refund = false,gm}) {
  const entry = state.log.find(item => item.id === id);
  const pending = entry?.outcome === 'pending';
  if (!gm || !entry || entry.ruling || !note.trim() || !['success','failure'].includes(outcome)
    || (refund && entry.outcome !== 'critical-success')) return state;
  const ep = pending ? entry.calculation.ep : refund ? 0 : entry.ep;
  return { ...state, activeEp:state.activeEp + entry.ep - ep,
    log:state.log.map(item => item === entry ? {...entry,ep,ruling:{outcome,note,refund}} : item) };
}
