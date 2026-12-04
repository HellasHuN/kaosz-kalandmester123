// Alapkönyv 180–181. A szegmensek a játék idejét jelölik.
const integer = n => Number.isSafeInteger(n) && n >= 0;
export function resolveSpellEffect(spell, context, cost, attempt) {
  const input = context.effect;
  if (!input || !integer(input.start) || !input.target?.trim() || !Number.isFinite(cost)) return null;
  const common = { spellId: spell.id, target: input.target.trim(), approvedEp: cost };
  if (spell.id === "official:gyorsitas") {
    const start = input.start + 2;
    const duration = 60 * context.units;
    return integer(duration) && duration > 0 ? { ...common, start, duration, end: start + duration } : null;
  }
  if (spell.id === "official:sebgyogyitas") {
    const dice = attempt.healingDice;
    if (input.target !== "self" || !Array.isArray(dice) || !dice.length ||
        ![6, 10].includes(input.rate) || cost !== dice.length * input.rate ||
        (input.rate === 10 && cost > 50) || dice.some(n => !integer(n) || n < 1 || n > 6)) return null;
    return { ...common, start: input.start, end: input.start, duration: 0, healingDice: dice,
      healing: dice.reduce((total, n) => total + n, 0) };
  }
  const text = String(input.duration ?? "").trim();
  const duration = /^\d+$/.test(text) ? Number(text) : text;
  if (duration === "" || (typeof duration === "number" && !integer(duration))) return null;
  return { ...common, start: input.start, duration, end: integer(duration) ? input.start + duration : duration };

}

export function accelerationAt(log, target, segment, normalSpeed, initiativeDie, physicalDuration) {
  const layers = Math.min(2, log.filter(({ effect }) => effect?.spellId === "official:gyorsitas" &&
    effect.target === target && effect.start <= segment && segment < effect.end).length);
  const factor = 2 ** layers;
  return { speed: Math.ceil(normalSpeed / factor), initiative: layers === 2 ? 1 : Math.ceil(initiativeDie / factor),
    physicalDuration: physicalDuration == null ? null : Math.ceil(physicalDuration / factor),
    staminaOnFailedPhysicalAction: layers === 2 };
}
