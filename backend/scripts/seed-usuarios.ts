// npm run db:seed-usuarios
// Cria/atualiza as contas de demonstração (cliente, gerente e cozinha), senha demo1234.
import { criarPool } from '../src/database/conexao.js';
import { seedUsuarios } from './usuarios-demo.js';

const pool = criarPool();
try {
  console.log('Contas de demonstração:');
  await seedUsuarios(pool);
  console.log('Pronto. Senha de todas: demo1234');
} finally {
  await pool.end();
}
