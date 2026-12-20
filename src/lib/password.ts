/** Staff password rules, mirroring supabase/config.jsonc: at least 12 characters, upper- and lower-case letters and a digit. */
export const PASSWORD_RULE = "At least 12 characters, with upper- and lower-case letters and a number.";

/** Supabase Auth hashes with bcrypt, which reads at most 72 bytes. */
export const PASSWORD_MAX_LENGTH = 72;

/** What's wrong with a password, in words for the person typing it, or null if it meets the rules. */
export function passwordProblem(password: string): string | null {
  if (password.length < 12) return "Use at least 12 characters.";
  if (password.length > PASSWORD_MAX_LENGTH) return `Use ${PASSWORD_MAX_LENGTH} characters or fewer.`;
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    return "Include an upper-case letter, a lower-case letter and a number.";
  }
  return null;
}

// Characters that are easy to read out or copy by hand: no 0/O/o, 1/l/I.
const ALPHABET = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** A random index below `size`, without the bias a plain modulo would add. */
function randomIndex(size: number): number {
  const limit = 256 - (256 % size);
  const byte = new Uint8Array(1);
  do crypto.getRandomValues(byte);
  while (byte[0] >= limit);
  return byte[0] % size;
}

/**
 * A new password for the Super Admin to hand to a Centre Manager, such as "h7Kp-x3Qm-2Wc9-vT4n":
 * 16 random characters (about 92 bits) in groups of four, so it can be read out or typed on a phone.
 */
export function generatePassword(): string {
  for (;;) {
    const characters = Array.from({ length: 16 }, () => ALPHABET[randomIndex(ALPHABET.length)]).join("");
    const password = characters.match(/.{4}/g)!.join("-");
    if (!passwordProblem(password)) return password;
  }
}
