import "server-only";
import bcrypt from "bcryptjs";

const BCRYPT_ROUNDS = 12;
const DUMMY_HASH = "$2b$12$C6UzMDM.H6dfI/f/IKcEe.4j9mF1YlM1Q7Q3lQ4J0h2rQ9m6sZ5V6";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  try {
    return await bcrypt.compare(password, hash);
  } catch {
    return false;
  }
}

export async function verifyDummyPassword(password: string): Promise<void> {
  try {
    await bcrypt.compare(password, DUMMY_HASH);
  } catch {
    // ignored - keeps timing similar when an account does not exist
  }
}
