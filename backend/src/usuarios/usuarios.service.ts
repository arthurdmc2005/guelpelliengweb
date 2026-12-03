import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { BAIRROS } from '../common/entidades.js';
import type { UsuarioPublico } from '../common/entidades.js';
import { conferirSenha, hashSenha } from '../common/senha.js';
import { existe, texto, validar } from '../common/util.js';
import { DbService, traduzirErro } from '../database/db.service.js';

export interface UsuarioDto {
  nome?: string;
  email?: string;
  tel?: string;
  senha?: string;
  /** Primeiro endereço, enviado junto no cadastro (opcional na API). */
  endereco?: { apelido?: string; rua?: string; bairro?: string; comp?: string };
}

const emailValido = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

/** Colunas públicas: senha_hash nunca sai do banco, a não ser no login. */
const COLUNAS = 'id, nome, email, tel, papel';

@Injectable()
export class UsuariosService {
  constructor(private readonly db: DbService) {}

  listar() {
    return this.db.query<UsuarioPublico>(`SELECT ${COLUNAS} FROM usuarios ORDER BY nome`);
  }

  async buscar(id: string) {
    const [u] = await this.db.query<UsuarioPublico>(`SELECT ${COLUNAS} FROM usuarios WHERE id = $1`, [id]);
    return existe(u, 'Usuário');
  }

  private async emailEmUso(email: string, excetoId: string | null = null) {
    const linhas = await this.db.query('SELECT 1 FROM usuarios WHERE email = $1 AND id IS DISTINCT FROM $2', [email, excetoId]);
    return linhas.length > 0;
  }

  /**
   * Cadastro (RF01). A senha é guardada com hash scrypt (RNF03). Toda conta nova é de cliente.
   * Se vier o primeiro endereço, cliente e endereço são gravados JUNTOS numa transação
   * explícita: ou os dois ficam no banco, ou nenhum (não sobra conta sem endereço).
   */
  async criar(dto: UsuarioDto): Promise<UsuarioPublico> {
    const nome = texto(dto.nome), email = texto(dto.email).toLowerCase(), tel = texto(dto.tel), senha = dto.senha ?? '';
    const end = dto.endereco;
    const rua = texto(end?.rua), bairro = texto(end?.bairro);
    validar({
      nome: nome.split(/\s+/).length < 2 && 'Informe nome e sobrenome.',
      email: !emailValido(email) && 'Informe um e-mail válido.',
      tel: tel.replace(/\D/g, '').length < 10 && 'Informe o celular com DDD.',
      senha: senha.length < 6 && 'Use pelo menos 6 caracteres.',
      rua: !!end && rua.length < 5 && 'Informe a rua e o número.',
      bairro: !!end && !BAIRROS.includes(bairro) && 'Escolha o bairro.',
    });
    if (await this.emailEmUso(email)) throw new ConflictException('Já existe uma conta com este e-mail.');

    const conexao = await this.db.conectar(); // as duas inserções usam ESTA conexão
    try {
      await conexao.query('BEGIN');

      // 1) o cliente
      const { rows } = await conexao.query<UsuarioPublico>(
        `INSERT INTO usuarios (nome, email, tel, senha_hash, papel)
         VALUES ($1, $2, $3, $4, 'cliente')
         RETURNING ${COLUNAS}`,
        [nome, email, tel, hashSenha(senha)],
      );
      const u = rows[0];

      // 2) o primeiro endereço, já como principal, apontando para o id gerado acima
      if (end) {
        await conexao.query(
          `INSERT INTO enderecos (usuario_id, apelido, rua, bairro, comp, principal)
           VALUES ($1, $2, $3, $4, $5, true)`,
          [u.id, texto(end.apelido) || 'Casa', rua, bairro, texto(end.comp)],
        );
      }

      await conexao.query('COMMIT'); // grava cliente + endereço de uma vez
      return u;
    } catch (e) {
      await conexao.query('ROLLBACK').catch(() => undefined); // desfaz o INSERT do cliente também
      throw traduzirErro(e);
    } finally {
      conexao.release(); // devolve a conexão ao pool
    }
  }

  async atualizar(id: string, dto: UsuarioDto): Promise<UsuarioPublico> {
    await this.buscar(id);
    let nome: string | null = null, email: string | null = null, senhaHash: string | null = null;
    if (dto.nome !== undefined) {
      nome = texto(dto.nome);
      validar({ nome: nome.split(/\s+/).length < 2 && 'Informe nome e sobrenome.' });
    }
    if (dto.email !== undefined) {
      email = texto(dto.email).toLowerCase();
      validar({ email: !emailValido(email) && 'Informe um e-mail válido.' });
      if (await this.emailEmUso(email, id)) throw new ConflictException('E-mail já em uso.');
    }
    if (dto.senha !== undefined) {
      validar({ senha: dto.senha.length < 6 && 'Use pelo menos 6 caracteres.' });
      senhaHash = hashSenha(dto.senha);
    }
    const [u] = await this.db.query<UsuarioPublico>(
      `UPDATE usuarios
          SET nome       = COALESCE($2, nome),
              email      = COALESCE($3, email),
              tel        = COALESCE($4, tel),
              senha_hash = COALESCE($5, senha_hash)
        WHERE id = $1
       RETURNING ${COLUNAS}`,
      [id, nome, email, dto.tel !== undefined ? texto(dto.tel) : null, senhaHash],
    );
    return existe(u, 'Usuário');
  }

  /** Os endereços saem junto (ON DELETE CASCADE); os pedidos ficam, sem o vínculo (SET NULL). */
  async remover(id: string) {
    const [u] = await this.db.query('DELETE FROM usuarios WHERE id = $1 RETURNING id', [id]);
    existe(u, 'Usuário');
    return { ok: true };
  }

  async login(email: string, senha: string): Promise<UsuarioPublico> {
    const e = texto(email).toLowerCase();
    validar({ email: !emailValido(e) && 'Informe um e-mail válido.', senha: (senha ?? '').length < 6 && 'A senha tem no mínimo 6 caracteres.' });
    const [u] = await this.db.query<UsuarioPublico & { senha_hash: string }>(
      `SELECT ${COLUNAS}, senha_hash FROM usuarios WHERE email = $1`,
      [e],
    );
    if (!u || !conferirSenha(senha, u.senha_hash)) throw new UnauthorizedException('E-mail ou senha incorretos.');
    const { senha_hash: _, ...publico } = u;
    return publico;
  }
}
