import { Injectable } from '@nestjs/common';
import { BAIRROS } from '../common/entidades.js';
import type { Endereco } from '../common/entidades.js';
import { existe, novoId, texto, validar } from '../common/util.js';
import { MemoriaService } from '../database/memoria.service.js';

export interface EnderecoDto {
  apelido?: string;
  rua?: string;
  bairro?: string;
  comp?: string;
  principal?: boolean;
}

@Injectable()
export class EnderecosService {
  constructor(private readonly db: MemoriaService) {}

  private garantirUsuario(usuarioId: string) {
    existe(this.db.usuarios.find((u) => u.id === usuarioId), 'Usuário');
  }

  listar(usuarioId: string) {
    this.garantirUsuario(usuarioId);
    return this.db.enderecos.filter((e) => e.usuarioId === usuarioId);
  }

  buscar(usuarioId: string, id: string) {
    return existe(this.db.enderecos.find((e) => e.id === id && e.usuarioId === usuarioId), 'Endereço');
  }

  private tornarPrincipal(e: Endereco) {
    this.db.enderecos.forEach((x) => { if (x.usuarioId === e.usuarioId) x.principal = x.id === e.id; });
  }

  criar(usuarioId: string, dto: EnderecoDto): Endereco {
    this.garantirUsuario(usuarioId);
    const rua = texto(dto.rua), bairro = texto(dto.bairro);
    validar({
      rua: rua.length < 5 && 'Informe a rua e o número.',
      bairro: !BAIRROS.includes(bairro) && 'Escolha o bairro.',
    });
    const primeiro = !this.db.enderecos.some((e) => e.usuarioId === usuarioId);
    const e: Endereco = { id: novoId('a'), usuarioId, apelido: texto(dto.apelido) || 'Endereço', rua, bairro, comp: texto(dto.comp), principal: primeiro };
    this.db.enderecos.push(e);
    if (dto.principal) this.tornarPrincipal(e);
    return e;
  }

  atualizar(usuarioId: string, id: string, dto: EnderecoDto): Endereco {
    const e = this.buscar(usuarioId, id);
    if (dto.rua !== undefined) { validar({ rua: texto(dto.rua).length < 5 && 'Informe a rua e o número.' }); e.rua = texto(dto.rua); }
    if (dto.bairro !== undefined) { validar({ bairro: !BAIRROS.includes(texto(dto.bairro)) && 'Escolha o bairro.' }); e.bairro = texto(dto.bairro); }
    if (dto.apelido !== undefined) e.apelido = texto(dto.apelido) || 'Endereço';
    if (dto.comp !== undefined) e.comp = texto(dto.comp);
    if (dto.principal) this.tornarPrincipal(e);
    return e;
  }

  remover(usuarioId: string, id: string) {
    const e = this.buscar(usuarioId, id);
    this.db.enderecos = this.db.enderecos.filter((x) => x.id !== id);
    if (e.principal) {
      const outro = this.db.enderecos.find((x) => x.usuarioId === usuarioId);
      if (outro) outro.principal = true;
    }
    return { ok: true };
  }
}
