import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import type { Categoria, Endereco, HistoricoVendas, Pagamento, Pedido, Produto, StatusPedido, Usuario } from './models';

/**
 * Todas as chamadas ao backend NestJS.
 * Em desenvolvimento o `ng serve` redireciona /api para http://localhost:3333 (proxy.conf.json).
 */
const API = '/api';

/** Erro de validação vindo do backend: { message, erros: { campo: 'mensagem' } } */
export class ApiError extends Error {
  constructor(message: string, readonly erros: Record<string, string> = {}, readonly status = 0) {
    super(message);
  }
}

@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);

  private async call<T>(obs: Observable<T>): Promise<T> {
    try {
      return await firstValueFrom(obs);
    } catch (e) {
      if (e instanceof HttpErrorResponse) {
        if (e.status === 0) throw new ApiError('Não foi possível falar com o servidor. O backend está rodando?');
        const body = e.error ?? {};
        const msg = Array.isArray(body.message) ? body.message.join(' ') : body.message;
        throw new ApiError(msg || 'Erro inesperado.', body.erros ?? {}, e.status);
      }
      throw e;
    }
  }

  // ---------- categorias ----------
  categorias = {
    listar: (ativas = false) => this.call(this.http.get<Categoria[]>(`${API}/categorias`, { params: ativas ? { ativas: 'true' } : {} })),
    criar: (dto: Partial<Categoria>) => this.call(this.http.post<Categoria>(`${API}/categorias`, dto)),
    atualizar: (id: string, dto: Partial<Categoria>) => this.call(this.http.patch<Categoria>(`${API}/categorias/${id}`, dto)),
    mover: (id: string, direcao: -1 | 1) => this.call(this.http.post<Categoria[]>(`${API}/categorias/${id}/mover`, { direcao })),
    remover: (id: string) => this.call(this.http.delete(`${API}/categorias/${id}`)),
  };

  // ---------- produtos ----------
  produtos = {
    listar: () => this.call(this.http.get<Produto[]>(`${API}/produtos`)),
    buscar: (id: string) => this.call(this.http.get<Produto>(`${API}/produtos/${id}`)),
    criar: (dto: Partial<Produto> | Record<string, unknown>) => this.call(this.http.post<Produto>(`${API}/produtos`, dto)),
    atualizar: (id: string, dto: Partial<Produto> | Record<string, unknown>) => this.call(this.http.patch<Produto>(`${API}/produtos/${id}`, dto)),
    remover: (id: string) => this.call(this.http.delete(`${API}/produtos/${id}`)),
  };

  // ---------- autenticação e usuários ----------
  auth = {
    login: (email: string, senha: string) => this.call(this.http.post<Usuario>(`${API}/auth/login`, { email, senha })),
    cadastro: (dto: { nome: string; email: string; tel: string; senha: string; endereco?: Partial<Endereco> }) => this.call(this.http.post<Usuario>(`${API}/auth/cadastro`, dto)),
  };

  usuarios = {
    listar: () => this.call(this.http.get<Usuario[]>(`${API}/usuarios`)),
    atualizar: (id: string, dto: Partial<Usuario> & { senha?: string }) => this.call(this.http.patch<Usuario>(`${API}/usuarios/${id}`, dto)),
    remover: (id: string) => this.call(this.http.delete(`${API}/usuarios/${id}`)),
  };

  enderecos = {
    listar: (uid: string) => this.call(this.http.get<Endereco[]>(`${API}/usuarios/${uid}/enderecos`)),
    criar: (uid: string, dto: Partial<Endereco>) => this.call(this.http.post<Endereco>(`${API}/usuarios/${uid}/enderecos`, dto)),
    atualizar: (uid: string, id: string, dto: Partial<Endereco>) => this.call(this.http.patch<Endereco>(`${API}/usuarios/${uid}/enderecos/${id}`, dto)),
    remover: (uid: string, id: string) => this.call(this.http.delete(`${API}/usuarios/${uid}/enderecos/${id}`)),
  };

  // ---------- pedidos ----------
  pedidos = {
    listar: (filtro: { status?: StatusPedido[]; usuarioId?: string } = {}) => {
      const params: Record<string, string> = {};
      if (filtro.status) params['status'] = filtro.status.join(',');
      if (filtro.usuarioId) params['usuarioId'] = filtro.usuarioId;
      return this.call(this.http.get<Pedido[]>(`${API}/pedidos`, { params }));
    },
    buscar: (id: string) => this.call(this.http.get<Pedido>(`${API}/pedidos/${id}`)),
    /** Histórico de vendas calculado no banco (JOIN + GROUP BY). */
    historico: (periodo: 'hoje' | '7' | 'todos') => this.call(this.http.get<HistoricoVendas>(`${API}/pedidos/historico`, { params: { periodo } })),
    criar: (dto: { usuarioId: string; enderecoId: string; pay: Pagamento; troco: string; itens: { pid: string; qty: number; obs: string }[] }) =>
      this.call(this.http.post<Pedido>(`${API}/pedidos`, dto)),
    atualizar: (id: string, dto: { status?: StatusPedido }) => this.call(this.http.patch<Pedido>(`${API}/pedidos/${id}`, dto)),
    avancar: (id: string) => this.call(this.http.post<Pedido>(`${API}/pedidos/${id}/avancar`, {})),
    remover: (id: string) => this.call(this.http.delete(`${API}/pedidos/${id}`)),
  };
}
