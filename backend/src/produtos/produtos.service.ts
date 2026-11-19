import { Injectable } from '@nestjs/common';
import type { Produto } from '../common/entidades.js';
import { existe, novoId, texto, validar } from '../common/util.js';
import { MemoriaService } from '../database/memoria.service.js';

export interface ProdutoDto {
  nome?: string;
  desc?: string;
  preco?: number | string;
  cat?: string;
  ativo?: boolean;
  art?: string;
}

export interface FiltroProdutos {
  q?: string;
  cat?: string;
  status?: 'ativos' | 'inativos' | 'todos';
}

const precoNum = (v: unknown) => (typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/\./g, '').replace(',', '.')));

@Injectable()
export class ProdutosService {
  constructor(private readonly db: MemoriaService) {}

  listar(f: FiltroProdutos = {}) {
    const q = (f.q ?? '').trim().toLowerCase();
    return this.db.produtos.filter(
      (p) =>
        (!f.cat || f.cat === 'todas' || p.cat === f.cat) &&
        (!f.status || f.status === 'todos' || (f.status === 'ativos' ? p.ativo : !p.ativo)) &&
        (!q || p.nome.toLowerCase().includes(q)),
    );
  }

  buscar(id: string) {
    return existe(this.db.produtos.find((p) => p.id === id), 'Produto');
  }

  private validarDto(dto: ProdutoDto, parcial: boolean) {
    const nome = texto(dto.nome);
    const preco = precoNum(dto.preco);
    validar({
      nome: (!parcial || dto.nome !== undefined) && nome.length < 3 && 'Dê um nome com pelo menos 3 letras.',
      preco: (!parcial || dto.preco !== undefined) && !(preco > 0) && 'Informe um preço válido, ex.: 29,90.',
      cat:
        (!parcial || dto.cat !== undefined) && !this.db.categorias.some((c) => c.id === dto.cat) && 'Escolha uma categoria válida.',
    });
    return { nome, preco };
  }

  criar(dto: ProdutoDto): Produto {
    const { nome, preco } = this.validarDto(dto, false);
    const p: Produto = {
      id: novoId('p'), nome, preco, cat: dto.cat!, desc: texto(dto.desc), art: dto.art || 'burger-classico', ativo: dto.ativo ?? true,
    };
    this.db.produtos.push(p);
    return p;
  }

  atualizar(id: string, dto: ProdutoDto): Produto {
    const p = this.buscar(id);
    const { nome, preco } = this.validarDto(dto, true);
    if (dto.nome !== undefined) p.nome = nome;
    if (dto.preco !== undefined) p.preco = preco;
    if (dto.cat !== undefined) p.cat = dto.cat;
    if (dto.desc !== undefined) p.desc = texto(dto.desc);
    if (dto.art !== undefined) p.art = dto.art;
    if (dto.ativo !== undefined) p.ativo = !!dto.ativo;
    return p;
  }

  remover(id: string) {
    this.buscar(id);
    this.db.produtos = this.db.produtos.filter((p) => p.id !== id);
    return { ok: true };
  }
}
