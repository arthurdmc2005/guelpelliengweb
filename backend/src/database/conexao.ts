import pg from 'pg';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Configuração da conexão com o PostgreSQL (Supabase).
 * Usada pelo DbService (dentro do Nest) e pelos scripts de banco (db:reset, db:seed-usuarios).
 */

/**
 * Lê o arquivo .env para process.env, sem biblioteca extra (process.loadEnvFile é do próprio Node).
 * Procura em backend/.env e depois no .env da raiz do repositório.
 * Na Vercel não existe .env: as variáveis vêm do painel do projeto, e aí não fazemos nada.
 */
export function carregarEnv() {
  for (const arquivo of ['.env', '../.env']) {
    const caminho = resolve(process.cwd(), arquivo);
    if (existsSync(caminho)) {
      process.loadEnvFile(caminho);
      return;
    }
  }
}

/**
 * Tira o "sslmode" da URL. O pg deixa o que vem na URL sobrepor o objeto `ssl`
 * passado no código, e nas versões novas "sslmode=require" passou a exigir a
 * verificação completa do certificado, o que falha com o certificado do Supabase.
 * Assim o SSL fica configurado em um só lugar: no criarPool() abaixo.
 */
function semSslmode(url: string) {
  try {
    const u = new URL(url);
    u.searchParams.delete('sslmode');
    return u.toString();
  } catch {
    return url;
  }
}

/**
 * Cria o pool de conexões.
 *
 * Por que um POOL e não uma conexão só? Abrir uma conexão com o banco é caro
 * (TCP + TLS + login). O pool mantém algumas conexões abertas e empresta uma para
 * cada consulta; quando a consulta termina, a conexão volta para o pool.
 *
 * Variáveis de ambiente:
 *   DATABASE_URL  (obrigatória) postgresql://usuario:senha@host:porta/banco
 *   DATABASE_SSL  "disable" para um Postgres local sem SSL (padrão: SSL ligado)
 *   DB_POOL_MAX   máximo de conexões abertas (padrão 5; na Vercel use 1 a 3)
 */
export function criarPool() {
  carregarEnv();
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL não definida. Coloque a URL do Supabase no arquivo .env.');

  // NUMERIC (código de tipo 1700 no Postgres) chega do driver como string ("29.90"),
  // porque o JavaScript não tem número decimal exato. Os preços daqui têm 2 casas
  // e cabem num number sem perder precisão, então convertemos para number.
  pg.types.setTypeParser(1700, (valor) => parseFloat(valor));

  return new pg.Pool({
    connectionString: semSslmode(url),
    // O Supabase exige SSL (conexão criptografada). rejectUnauthorized: false aceita
    // o certificado do Supabase, que não é assinado por uma autoridade pública.
    // Para validar o certificado de verdade: baixe o CA no painel do Supabase e use ssl: { ca }.
    ssl: process.env.DATABASE_SSL === 'disable' ? false : { rejectUnauthorized: false },
    max: Number(process.env.DB_POOL_MAX ?? 5),
    idleTimeoutMillis: 10_000, // fecha conexões paradas há mais de 10 s
    connectionTimeoutMillis: 10_000, // desiste se o banco não responder em 10 s
  });
}
