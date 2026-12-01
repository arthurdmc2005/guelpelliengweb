# DarkGrill: sistema de delivery de hamburgueria

Front-end em **Angular** e back-end em **NestJS** (TypeScript), com o banco de dados **PostgreSQL**
hospedado no **Supabase**. O back-end acessa o banco com o driver [`pg`](https://node-postgres.com)
e **SQL explícito e parametrizado** (`$1, $2...`), sem ORM.

```
├── backend/
│   ├── database/     ← scripts SQL: 01_schema, 02_procedures, 03_seed, 04_consultas_demo
│   ├── scripts/      ← npm run db:reset e npm run db:seed-usuarios
│   └── src/          ← API NestJS (um service com SQL por recurso)
├── frontend/         ← app Angular
├── index.html        ← protótipo original (só referência)
└── APRESENTACAO_TRECHOS.md ← trechos de código usados nos slides
```

## Pré-requisitos

- **Node.js 24.15 ou mais novo.** O Angular CLI recusa versões anteriores; também serve a 22.22.3+. Confira com `node -v`.
- **npm**, que já vem com o Node.
- **Um projeto no [Supabase](https://supabase.com)**. O plano gratuito basta. Também funciona com qualquer PostgreSQL 13+.

---

## 1. Configurar o `.env`

O `.env` guarda a URL de conexão com o banco. Ele **não vai para o Git** nem para o `.zip` de
entrega, porque contém a senha do banco. Cada pessoa cria o seu.

1. No painel do Supabase, abra o projeto e clique em **Connect**, no topo.
2. Escolha **Session pooler** e copie a URI. Ela começa com `postgresql://` e termina com `:5432/postgres`.
   Não use a "Direct connection", que só funciona com IPv6.
3. Crie um arquivo chamado `.env` **na raiz do repositório**, ao lado deste README, com uma linha:

   ```bash
   DATABASE_URL=postgresql://postgres.abcdefghijkl:SUA_SENHA@aws-0-sa-east-1.pooler.supabase.com:5432/postgres
   ```

Cuidados:

- **`[YOUR-PASSWORD]`:** troque pela senha do banco, sem os colchetes. É a senha definida ao criar o projeto; se esqueceu, redefina em *Project Settings › Database*.
- **Formato:** sem aspas e sem espaços antes ou depois do `=`.
- **Caracteres especiais na senha:** `@ # / : ? %` quebram a URL. Troque por `%40 %23 %2F %3A %3F %25` ou use uma senha só com letras e números.
- **Variáveis opcionais:**

  ```bash
  DB_POOL_MAX=5          # máximo de conexões abertas (padrão 5)
  DATABASE_SSL=disable   # só para um PostgreSQL local sem SSL; o Supabase exige SSL
  ```

O back-end também aceita o `.env` dentro de `backend/`.

---

## 2. Instalar as dependências

```bash
cd backend  && npm install
cd ../frontend && npm install
```

---

## 3. Montar o banco (scripts SQL)

Os scripts ficam em `backend/database/` e são executados nesta ordem:

| Arquivo | O que faz |
|---|---|
| `01_schema.sql` | Cria as 7 tabelas com PK, FK, CHECK, índices e RLS. **Apaga as tabelas existentes.** |
| `02_procedures.sql` | Cria as procedures PL/pgSQL `sp_finalizar_pedido` e `sp_atualizar_status_pedido` |
| `03_seed.sql` | Cardápio (5 categorias, 15 produtos), clientes de Diamantina e 20 pedidos dos últimos 7 dias |
| `04_consultas_demo.sql` | Exemplos para a apresentação: CRUD, JOIN, GROUP BY, CALL e ROLLBACK. **Não** faz parte da montagem |

### Opção A: um comando (recomendado)

```bash
cd backend
npm run db:reset
```

Esse comando roda o 01, o 02 e o 03 e depois cria as contas de demonstração, tudo numa transação
só: se algo falhar, o banco fica como estava. O resultado esperado é:

```
✓ 01_schema.sql
✓ 02_procedures.sql
✓ 03_seed.sql
Banco pronto: 5 categorias, 15 produtos, 20 usuários, 20 pedidos.
```

> ⚠️ `db:reset` **apaga todos os dados** e recria o banco do zero. Use para montar o banco ou voltar ao estado inicial.

### Opção B: pelo SQL Editor do Supabase

1. Cole e execute `01_schema.sql`, depois `02_procedures.sql` e depois `03_seed.sql`.
2. No terminal, rode `cd backend && npm run db:seed-usuarios`.

As senhas usam hash scrypt, que é gerado em TypeScript; por isso as contas de demonstração saem desse script, e não do SQL.

### Contas de demonstração

A senha de todas é **`demo1234`**. A tela de login tem botões que preenchem esses dados.

| E-mail | Papel | Depois do login vai para |
|---|---|---|
| ana.souza@email.com | cliente (2 endereços e 3 pedidos antigos) | cardápio |
| carla@darkgrill.com | gerente | Gestão (Kanban) |
| cozinha@darkgrill.com | cozinha | tela da Cozinha |

O `db:seed-usuarios` pode ser rodado de novo a qualquer momento: ele atualiza as contas e não cria duplicadas.

---

## 4. Iniciar o sistema

Use **dois terminais**, que devem ficar abertos enquanto o sistema estiver em uso:

```bash
# Terminal 1: API em http://localhost:3333/api
cd backend
npm run start:dev
```

```bash
# Terminal 2: site em http://localhost:4200
cd frontend
npm start
```

Para conferir:

1. Abra **http://localhost:3333/api/health**. A resposta deve ser `{"ok":true,"banco":"conectado",...}`.
2. Abra **http://localhost:4200** no navegador.

| Endereço | Tela |
|---|---|
| http://localhost:4200 | Cardápio, carrinho, checkout e acompanhamento do pedido (cliente) |
| http://localhost:4200/login | Entrar e criar conta, com os botões de demonstração |
| http://localhost:4200/gestao | Kanban, produtos, categorias e histórico de vendas (gerente) |
| http://localhost:4200/cozinha | Tela da cozinha |

> O carrinho e o login ficam só na memória do navegador: apertar F5 limpa os dois. As rotas da API
> e as telas de Gestão e Cozinha **ainda não são protegidas** por autenticação.

### Problemas comuns

| Sintoma | Causa provável |
|---|---|
| `DATABASE_URL não definida` | O `.env` não existe, está no lugar errado ou a linha não começa com `DATABASE_URL=` |
| `password authentication failed` | Senha errada, ou `[YOUR-PASSWORD]` não foi trocado |
| `getaddrinfo ENOTFOUND` / `ENETUNREACH` | URL da "Direct connection" (IPv6); use a do **Session pooler** |
| `/api/health` responde 503 | A API está no ar, mas não alcança o banco; veja o erro no Terminal 1 |
| `The Angular CLI requires a minimum Node.js version` | Atualize o Node (com nvm: `nvm install 24 && nvm alias default 24`) |
| Site abre, mas aparece "O backend está rodando?" | O Terminal 1 (API) não está rodando |

---

## Como o back-end usa o banco

Todo acesso passa por `backend/src/database/db.service.ts` (`DbService`). A conexão é
configurada em `backend/src/database/conexao.ts`, com pool de conexões, SSL e conversão de `NUMERIC`.

| Funcionalidade | Recurso do banco |
|---|---|
| Finalizar pedido (checkout) | `CALL sp_finalizar_pedido(...)`: valida, copia endereço, nome e preço, calcula o total e grava o histórico numa transação |
| Mudar status (Kanban e cozinha) | `CALL sp_atualizar_status_pedido($1, $2)`: valida a transição e faz o `UPDATE` e o `INSERT` no histórico juntos |
| Cadastro de cliente com o 1º endereço | Transação explícita: `BEGIN` → `INSERT usuarios` → `INSERT enderecos` → `COMMIT` (`ROLLBACK` se falhar) |
| Mover categoria | Transação explícita: `BEGIN` → 2 `UPDATE`s → `COMMIT` |
| Kanban, cozinha e acompanhamento | Consulta com `JOIN` de pedidos, usuarios, itens_pedido e produtos, com `GROUP BY` |
| Histórico de vendas | `JOIN` + `GROUP BY` no banco: resumo, pedidos encerrados e mais vendidos |
| Acompanhar pedido | O front relê o status no banco a cada 4 s, sem recarregar a página |

Os trechos de código de cada item estão em [APRESENTACAO_TRECHOS.md](APRESENTACAO_TRECHOS.md).

## Endpoints da API

| Recurso | Rotas |
|---|---|
| Saúde | `GET /api/health` (faz `SELECT now()` no banco) |
| Autenticação | `POST /api/auth/login` · `POST /api/auth/cadastro` (aceita `endereco`) · `GET /api/auth/bairros` |
| Usuários | `GET/POST /api/usuarios` · `GET/PATCH/DELETE /api/usuarios/:id` |
| Endereços | `GET/POST /api/usuarios/:uid/enderecos` · `GET/PATCH/DELETE /api/usuarios/:uid/enderecos/:id` |
| Categorias | `GET/POST /api/categorias` · `GET/PATCH/DELETE /api/categorias/:id` · `POST /api/categorias/:id/mover` |
| Produtos | `GET/POST /api/produtos` (filtros `?q=&cat=&status=`) · `GET/PATCH/DELETE /api/produtos/:id` |
| Pedidos | `GET/POST /api/pedidos` (filtros `?status=novo,preparo&usuarioId=`) · `GET /api/pedidos/historico?periodo=hoje\|7\|todos` · `GET/PATCH/DELETE /api/pedidos/:id` · `POST /api/pedidos/:id/avancar` |

## Onde cada tela está

| Tela | Requisito | Arquivo (em `frontend/src/app/`) |
|---|---|---|
| Cardápio e detalhe do produto | RF02, RF03 | `cliente/cardapio.ts`, `cliente/cliente-layout.*` |
| Carrinho | RF03 | `cliente/carrinho.ts` |
| Entrar e criar conta | RF01, RNF03 | `cliente/login.ts` (senha com hash scrypt no back-end) |
| Finalizar pedido | RF04 | `cliente/checkout.ts` |
| Acompanhar pedido | RF05, RNF02 | `cliente/pedido.ts` |
| Minha conta e endereços | RF01 | `cliente/conta.ts`, `cliente/endereco-form.ts` |
| Kanban de pedidos | RF06 | `gestao/kanban.ts` |
| Produtos | RF07 | `gestao/produtos.ts` |
| Categorias | RF08 | `gestao/categorias.ts` |
| Histórico de vendas | RF09 | `gestao/historico.ts` |
| Cozinha | RF06, RNF02 | `cozinha/cozinha.ts` |

## Publicar na Vercel (opcional)

O `vercel.json` já compila os dois projetos. Nas variáveis de ambiente do projeto na Vercel,
cadastre `DATABASE_URL` com a URL do **Transaction pooler** do Supabase (porta **6543**) e
`DB_POOL_MAX=1`, porque cada instância serverless abre o próprio pool.
