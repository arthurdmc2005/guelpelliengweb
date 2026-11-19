import { BadRequestException, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

/** Gera um id curto. Quando entrar o Postgres, o banco passa a gerar os ids. */
export const novoId = (prefixo = '') => prefixo + randomUUID().replace(/-/g, '').slice(0, 8);

export function existe<T>(item: T | undefined, nome: string): T {
  if (!item) throw new NotFoundException(`${nome} não encontrado(a).`);
  return item;
}

/** Junta as mensagens de validação e lança 400 se houver alguma. */
export function validar(erros: Record<string, string | false | undefined>) {
  const msgs = Object.fromEntries(Object.entries(erros).filter(([, v]) => !!v)) as Record<string, string>;
  if (Object.keys(msgs).length) throw new BadRequestException({ message: 'Dados inválidos', erros: msgs });
}

export const texto = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
