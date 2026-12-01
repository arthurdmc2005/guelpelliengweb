// npm run db:reset
// APAGA e recria o banco: roda 01_schema.sql, 02_procedures.sql e 03_seed.sql e
// depois cria as contas de demonstração. Tudo numa transação só: se algum passo
// falhar, o banco fica exatamente como estava antes.
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { criarPool } from '../src/database/conexao.js';
import { seedUsuarios } from './usuarios-demo.js';

const ARQUIVOS = ['01_schema.sql', '02_procedures.sql', '03_seed.sql'];

const pool = criarPool();
const conexao = await pool.connect();
try {
  // Mostra para qual servidor vai (sem a senha), para ninguém resetar o banco errado.
  const url = new URL(process.env.DATABASE_URL!);
  console.log(`Resetando o banco em ${url.hostname}:${url.port || 5432}${url.pathname}\n`);

  await conexao.query('BEGIN');
  for (const arquivo of ARQUIVOS) {
    const sql = await readFile(resolve(import.meta.dirname, '../database', arquivo), 'utf8');
    // Sem parâmetros, o pg usa o protocolo "simples", que aceita vários comandos
    // e blocos $$ ... $$ num texto só (o arquivo inteiro).
    await conexao.query(sql);
    console.log(`✓ ${arquivo}`);
  }
  console.log('Contas de demonstração:');
  await seedUsuarios(conexao);
  await conexao.query('COMMIT');

  const { rows } = await conexao.query(
    `SELECT (SELECT COUNT(*) FROM categorias)::int AS categorias, (SELECT COUNT(*) FROM produtos)::int AS produtos,
            (SELECT COUNT(*) FROM usuarios)::int   AS usuarios,   (SELECT COUNT(*) FROM pedidos)::int  AS pedidos`,
  );
  const r = rows[0];
  console.log(`\nBanco pronto: ${r.categorias} categorias, ${r.produtos} produtos, ${r.usuarios} usuários, ${r.pedidos} pedidos.`);
} catch (e) {
  await conexao.query('ROLLBACK').catch(() => undefined);
  console.error('\nFalhou, nada foi alterado (ROLLBACK):', e instanceof Error ? e.message : e);
  process.exitCode = 1;
} finally {
  conexao.release();
  await pool.end();
}
