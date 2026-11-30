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
