import type pg from 'pg';
import { hashSenha } from '../src/common/senha.js';

/** Senha das três contas de demonstração (também usada pelos botões do login no front). */
export const SENHA_DEMO = 'demo1234';

const CONTAS = [
  { id: 'u-ana', nome: 'Ana Souza', email: 'ana.souza@email.com', tel: '(38) 99876-5432', papel: 'cliente' },
  { id: 'u-carla', nome: 'Carla Mendes', email: 'carla@darkgrill.com', tel: '(38) 99911-2233', papel: 'gerente' },
  { id: 'u-cozinha', nome: 'Cozinha DarkGrill', email: 'cozinha@darkgrill.com', tel: '(38) 99944-5566', papel: 'cozinha' },
];

/**
 * Cria (ou atualiza) as contas de demonstração com a senha em hash scrypt,
 * usando o mesmo hashSenha do back-end. Pode rodar quantas vezes quiser:
 * o UPSERT (INSERT ... ON CONFLICT (email) DO UPDATE) não duplica ninguém.
 * A Ana ganha os 2 endereços dela se ainda não tiver nenhum.
 */
export async function seedUsuarios(db: pg.Pool | pg.PoolClient) {
  for (const c of CONTAS) {
    const { rows } = await db.query<{ id: string }>(
      `INSERT INTO usuarios (id, nome, email, tel, papel, senha_hash)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (email) DO UPDATE
         SET nome = EXCLUDED.nome, tel = EXCLUDED.tel, papel = EXCLUDED.papel, senha_hash = EXCLUDED.senha_hash
       RETURNING id`,
      [c.id, c.nome, c.email, c.tel, c.papel, hashSenha(SENHA_DEMO)],
    );
    console.log(`  ✓ ${c.email.padEnd(24)} (${c.papel})`);

    if (c.papel === 'cliente') {
      const usuarioId = rows[0].id;
      const { rowCount } = await db.query('SELECT 1 FROM enderecos WHERE usuario_id = $1', [usuarioId]);
      if (!rowCount) {
        await db.query(
          `INSERT INTO enderecos (usuario_id, apelido, rua, bairro, comp, principal) VALUES
             ($1, 'Casa',     'Rua da Glória, 215', 'Centro', 'Casa azul, portão de madeira', true),
             ($1, 'Trabalho', 'Rua Direita, 88',    'Centro', 'Sala 3',                       false)`,
          [usuarioId],
        );
        console.log('    + 2 endereços em Diamantina');
      }
    }
  }
}
