const EXCLUDED = new Set(["0", "O", "1", "I", "L"]);
const ALPHABET = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"].filter((char) => !EXCLUDED.has(char)).join("");
const LENGTH = 5;

function hashSeed(seed: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function codeFromRandom(random: () => number): string {
  let code = "";
  for (let i = 0; i < LENGTH; i += 1) {
    code += ALPHABET[Math.floor(random() * ALPHABET.length)]!;
  }
  return code;
}

export function deterministicReferralCode(ownerKey: string, taken: ReadonlySet<string>): string {
  for (let salt = 0; ; salt += 1) {
    const random = mulberry32(hashSeed(`${ownerKey}:${salt}`));
    const candidate = codeFromRandom(random);
    if (!taken.has(candidate)) return candidate;
  }
}
