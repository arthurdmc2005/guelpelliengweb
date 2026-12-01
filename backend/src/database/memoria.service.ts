import { Injectable } from '@nestjs/common';
import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto';
import type { Categoria, Endereco, Pedido, Produto, Usuario } from '../common/entidades.js';

export function hashSenha(senha: string) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(senha, salt, 32).toString('hex')}`;
}
export function conferirSenha(senha: string, hash: string) {
  const [salt, h] = hash.split(':');
  return timingSafeEqual(Buffer.from(h, 'hex'), scryptSync(senha, salt, 32));
}

/**
 * Guarda tudo em arrays na memória (some ao reiniciar o servidor).
 * Começa vazio: categorias, produtos e contas são cadastrados pelo próprio sistema.
 */
@Injectable()
export class MemoriaService {
  categorias: Categoria[] = [];
  produtos: Produto[] = [];
  usuarios: Usuario[] = [];
  enderecos: Endereco[] = [];
  pedidos: Pedido[] = [];
  proximoNumero = 1;
}
