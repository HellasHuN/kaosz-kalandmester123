import { maxHealth } from "../eletero.js";

// Apply the log entry and character resource changes in the same save.
export function withCastSettlement(character, previous, next) {
  if (next === previous) return character;
  const last = next.castingLog?.at(-1);
  const fp = (last?.overflowFp ?? 0) + (last?.ownFp ?? 0);
  const healing = last?.effect?.target === "self" ? last.effect.healing ?? 0 : 0;
  if (!Number.isSafeInteger(healing) || healing < 0 || !Number.isSafeInteger(fp) || (!fp && !healing) ||
      previous.castingLog?.some(entry => entry.id === last.id)) return { ...character, magic: next };
  const before = character.currentFp ?? maxHealth(character);
  const after = healing ? Math.min(maxHealth(character), Math.max(0, before - fp) + healing) : Math.max(0, before - fp);
  const castingLog = [...next.castingLog.slice(0, -1), { ...last, previousFp: before, remainingFp: after }];
  return { ...character, currentFp: after, magic: { ...next, castingLog } };
}
