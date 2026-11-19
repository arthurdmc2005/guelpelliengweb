import { ConflictException, Injectable } from '@nestjs/common';
import type { Categoria } from '../common/entidades.js';
import { existe, novoId, texto, validar } from '../common/util.js';
import { MemoriaService } from '../database/memoria.service.js';

export interface CategoriaDto {
  nome?: string;
  ativo?: boolean;
}

@Injectable()
export class CategoriasService {
  constructor(private readonly db: MemoriaService) {}

  /** Lista na ordem do cardápio, com a contagem de produtos. */
  listar(apenasAtivas = false) {
    return [...this.db.categorias]
      .filter((c) => !apenasAtivas || c.ativo)
      .sort((a, b) => a.ordem - b.ordem)
      .map((c) => ({ ...c, totalProdutos: this.db.produtos.filter((p) => p.cat === c.id).length }));
  }

  buscar(id: string) {
    return existe(this.db.categorias.find((c) => c.id === id), 'Categoria');
  }

  criar(dto: CategoriaDto): Categoria {
    const nome = texto(dto.nome);
    validar({ nome: nome.length < 3 && 'Use pelo menos 3 letras.' });
    const ordem = Math.max(-1, ...this.db.categorias.map((c) => c.ordem)) + 1;
    const cat: Categoria = { id: novoId('c'), nome, ativo: dto.ativo ?? true, ordem };
    this.db.categorias.push(cat);
    return cat;
  }

  atualizar(id: string, dto: CategoriaDto): Categoria {
    const cat = this.buscar(id);
    if (dto.nome !== undefined) {
      const nome = texto(dto.nome);
      validar({ nome: nome.length < 3 && 'Use pelo menos 3 letras.' });
      cat.nome = nome;
    }
    if (dto.ativo !== undefined) cat.ativo = !!dto.ativo;
    return cat;
  }

  /** Sobe (-1) ou desce (+1) a categoria na ordem do cardápio. */
  mover(id: string, direcao: number) {
    const lista = [...this.db.categorias].sort((a, b) => a.ordem - b.ordem);
    const i = lista.findIndex((c) => c.id === id);
    if (i < 0) this.buscar(id);
    const j = i + (direcao < 0 ? -1 : 1);
    if (j >= 0 && j < lista.length) [lista[i].ordem, lista[j].ordem] = [lista[j].ordem, lista[i].ordem];
    return this.listar();
  }

  remover(id: string) {
    this.buscar(id);
    if (this.db.produtos.some((p) => p.cat === id))
      throw new ConflictException('Esta categoria ainda tem produtos. Mova ou exclua os produtos antes.');
    this.db.categorias = this.db.categorias.filter((c) => c.id !== id);
    return { ok: true };
  }
}
