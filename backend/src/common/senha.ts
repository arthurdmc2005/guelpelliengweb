import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

/**
 * Senhas (RNF03): guardamos só "salt:hash" com scrypt, nunca a senha.
 * O salt aleatório faz duas senhas iguais gerarem hashes diferentes.
 */
export function hashSenha(senha: string) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(senha, salt, 32).toString('hex')}`;
}

/** Confere a senha. Hash em formato inválido (ex.: '!' = conta sem login) nunca confere. */
export function conferirSenha(senha: string, hash: string) {
  const [salt, h] = hash.split(':');
  if (!salt || !/^[0-9a-f]{64}$/.test(h ?? '')) return false;
  return timingSafeEqual(Buffer.from(h, 'hex'), scryptSync(senha, salt, 32));
}
