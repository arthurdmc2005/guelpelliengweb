import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Usuario, UsuarioPublico } from '../common/entidades.js';
import { existe, novoId, texto, validar } from '../common/util.js';
import { conferirSenha, hashSenha, MemoriaService } from '../database/memoria.service.js';

export interface UsuarioDto {
  nome?: string;
  email?: string;
  tel?: string;
  senha?: string;
}

const emailValido = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const publico = ({ senhaHash: _, ...u }: Usuario): UsuarioPublico => u;

@Injectable()
export class UsuariosService {
  constructor(private readonly db: MemoriaService) {}

  listar() {
    return this.db.usuarios.map(publico);
  }

  private achar(id: string) {
    return existe(this.db.usuarios.find((u) => u.id === id), 'Usuário');
  }

  buscar(id: string) {
    return publico(this.achar(id));
  }

  /** Cadastro (RF01). A senha é guardada com hash scrypt (RNF03). */
  criar(dto: UsuarioDto): UsuarioPublico {
    const nome = texto(dto.nome), email = texto(dto.email).toLowerCase(), tel = texto(dto.tel), senha = dto.senha ?? '';
    validar({
      nome: nome.split(/\s+/).length < 2 && 'Informe nome e sobrenome.',
      email: !emailValido(email) && 'Informe um e-mail válido.',
      tel: tel.replace(/\D/g, '').length < 10 && 'Informe o celular com DDD.',
      senha: senha.length < 6 && 'Use pelo menos 6 caracteres.',
    });
    if (this.db.usuarios.some((u) => u.email === email)) throw new ConflictException('Já existe uma conta com este e-mail.');
    const u: Usuario = { id: novoId('u'), nome, email, tel, senhaHash: hashSenha(senha) };
    this.db.usuarios.push(u);
    return publico(u);
  }

  atualizar(id: string, dto: UsuarioDto): UsuarioPublico {
    const u = this.achar(id);
    if (dto.nome !== undefined) {
      validar({ nome: texto(dto.nome).split(/\s+/).length < 2 && 'Informe nome e sobrenome.' });
      u.nome = texto(dto.nome);
    }
    if (dto.email !== undefined) {
      const email = texto(dto.email).toLowerCase();
      validar({ email: !emailValido(email) && 'Informe um e-mail válido.' });
      if (this.db.usuarios.some((x) => x.email === email && x.id !== id)) throw new ConflictException('E-mail já em uso.');
      u.email = email;
    }
    if (dto.tel !== undefined) u.tel = texto(dto.tel);
    if (dto.senha !== undefined) {
      validar({ senha: dto.senha.length < 6 && 'Use pelo menos 6 caracteres.' });
      u.senhaHash = hashSenha(dto.senha);
    }
    return publico(u);
  }

  remover(id: string) {
    this.achar(id);
    this.db.usuarios = this.db.usuarios.filter((u) => u.id !== id);
    this.db.enderecos = this.db.enderecos.filter((e) => e.usuarioId !== id);
    return { ok: true };
  }

  login(email: string, senha: string): UsuarioPublico {
    const e = texto(email).toLowerCase();
    validar({ email: !emailValido(e) && 'Informe um e-mail válido.', senha: (senha ?? '').length < 6 && 'A senha tem no mínimo 6 caracteres.' });
    const u = this.db.usuarios.find((x) => x.email === e);
    if (!u || !conferirSenha(senha, u.senhaHash)) throw new UnauthorizedException('E-mail ou senha incorretos.');
    return publico(u);
  }
}
