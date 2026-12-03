import { BadRequestException, NotFoundException } from '@nestjs/common';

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
