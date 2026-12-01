const numeric = (label, min = 1, max = 999, initial = min) => ({ label, min, max, initial });
const choices = (label, values) => ({ label, values, initial: Object.keys(values)[0] });
const line = label => ({ label, initial: "", text: true });

export function fields(spell, level, params = {}) {
  switch (spell.key) {
    case "tundertuz": return { count: numeric("Kijelölt célszemélyek (0 = legközelebbi)", 0, 3), target: line("Célszemélyek") };
    case "lathatatlansag": return { minutes: numeric("Időtartam (perc)"), target: line("Megérintett alany") };
    case "lathatatlansag-erzekelese": return { variant: choices("Érzékelés", { base: "10 m / 1 perc", double: "20 m / emelt változat" }) };
    case "illatorgia": return { count: numeric("Illatok száma"), mode: choices("Hatás", { create: "Létrehozás", alter: "Átalakítás", remove: "Eltüntetés", none: "Teljes szaghiány" }), target: line("Illatok és célterület") };
    case "langolo-runa": return { height: numeric("Rúnamagasság (méter)"), count: numeric("Rúnák száma", 1, 999, 2), target: line("Rúnafelirat") };
    case "buzfal": return { volume: numeric("Térfogat (m³)"), target: line("A fal alakja és helye") };
    case "illuzio-erzekelese": return { variant: choices("Vizsgált sáv", { base: "5 × 10 m", wide: "10 × 10 m", long: "5 × 20 m" }) };
    case "orzo-rem": return { hours: numeric("Őrzés (óra)"), mode: choices("Őrzött cél", { area: "Terület", object: "Tárgy", person: "Személy" }),
      ...((params.mode ?? "area") === "area" && { area: numeric("Terület (m²)", 1, level * 20) }), target: line("Őrzött hely, tárgy vagy személy") };
    case "arnyektolvaj": return { days: numeric("Időtartam (nap)", 1, 3), delay: numeric("Az árnyék eltűnéséig (perc)", 1, 10), target: line("Megérintett célpont") };
    default: return {};
  }
}

export function quote(spell, input = {}, level) {
  const controls = fields(spell, level, input);
  const params = {};
  for (const [key, field] of Object.entries(controls)) {
    const value = input[key] ?? field.initial;
    if (field.values ? !Object.hasOwn(field.values, value) : field.text ? typeof value !== "string" || value.length > 300 :
      !Number.isSafeInteger(value) || value < field.min || value > field.max) return null;
    params[key] = value;
  }
  let { duration, difficulty } = spell;
  let ep = spell.ep.amount;
  let breakdown = "Alapár";
  let effect = spell.effect;
  switch (spell.key) {
    case "tundertuz":
      ep = 6 * Math.max(1, params.count);
      breakdown = `6 Ep × ${Math.max(1, params.count)} célszemély`;
      duration = `${50 * level} szegmens`;
      break;
    case "lathatatlansag":
      ep = 10 * params.minutes;
      duration = `legfeljebb ${params.minutes} perc`;
      breakdown = `10 Ep × ${params.minutes} perc (errata)`;
      break;
    case "lathatatlansag-erzekelese": {
      const doubled = params.variant === "double";
      ep = doubled ? 40 : 20;
      difficulty = doubled ? 6 : 5;
      duration = doubled ? "legfeljebb 2 perc (a duplázás módja KM-döntés)" : "1 perc";
      effect = `Kékes aura mutatja a láthatatlan dolgokat ${doubled ? 20 : 10} méteren belül.`;
      breakdown = doubled ? "20 Ep × 2" : "Alapár";
      break;
    }
    case "illatorgia":
      ep = 5 * (params.mode === "none" ? 1 : params.count);
      breakdown = `5 Ep × ${ep / 5} illathatás`;
      break;
    case "langolo-runa":
      ep = Math.max(10 * params.height, 5 * params.count);
      breakdown = `Méretkeret: ${10 * params.height} Ep · rúnakeret: ${5 * params.count} Ep · a nagyobbik`;
      effect = `${params.count} rúna, ${params.height} m magasság, ${params.count} g foszfor. ${effect}`;
      break;
    case "buzfal":
      ep = 5 * params.volume;
      breakdown = `5 Ep × ${params.volume} m³`;
      break;
    case "illuzio-erzekelese":
      ep = params.variant === "base" ? 25 : 50;
      effect = `Vizsgált sáv: ${controls.variant.values[params.variant]}.`;
      breakdown = ep === 50 ? "25 Ep × 2" : "Alapár";
      break;
    case "orzo-rem":
      ep = 30 * params.hours;
      duration = `${params.hours} óra`;
      breakdown = `30 Ep × ${params.hours} óra`;
      break;
    case "arnyektolvaj":
      ep = 40 * params.days;
      duration = `${params.days} nap`;
      effect = `Az árnyék ${params.delay} perc után tűnik el, és a hatóidő végén visszatér.`;
      breakdown = `40 Ep × ${params.days} nap`;
      break;
  }
  return { ep, difficulty, duration, breakdown, effect, params };
}
