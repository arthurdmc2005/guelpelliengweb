# DarkGrill — Sistema de Delivery

Versão em **Angular (frontend)** + **NestJS (backend)** do protótipo `index.html`.

```
guelpelli/
├── index.html   ← protótipo original (referência)
├── backend/     ← API NestJS (dados em memória, por enquanto)
└── frontend/    ← app Angular (mesmo visual do protótipo)
```

## Como rodar

Em dois terminais:

```bash
# 1) backend → http://localhost:3333/api
cd backend
npm install        # o .npmrc já liga legacy-peer-deps (bug do npm 10)
npm run start:dev

# 2) frontend → http://localhost:4200
cd frontend
npm install
npm start          # o proxy.conf.json manda /api para o backend
```

Conta de demonstração: `ana.souza@email.com` / `demo1234`.

> **Sem banco por enquanto:** os dados ficam na memória do backend. Reiniciar o backend volta
> tudo para os dados de exemplo. No front nada é salvo no navegador: dar F5 zera carrinho e login.

## Endpoints (CRUD)

| Recurso | Rotas |
|---|---|
| Categorias | `GET/POST /api/categorias` · `GET/PATCH/DELETE /api/categorias/:id` · `POST /api/categorias/:id/mover` |
| Produtos | `GET/POST /api/produtos` (filtros `?q=&cat=&status=`) · `GET/PATCH/DELETE /api/produtos/:id` |
| Usuários | `GET/POST /api/usuarios` · `GET/PATCH/DELETE /api/usuarios/:id` |
| Endereços | `GET/POST /api/usuarios/:uid/enderecos` · `GET/PATCH/DELETE /api/usuarios/:uid/enderecos/:id` |
| Autenticação | `POST /api/auth/login` · `POST /api/auth/cadastro` |
| Pedidos | `GET/POST /api/pedidos` (filtros `?status=novo,preparo&usuarioId=`) · `GET/PATCH/DELETE /api/pedidos/:id` · `POST /api/pedidos/:id/avancar` |

O carrinho é um CRUD só do front (adicionar, mudar quantidade/observação, remover).

## Onde cada funcionalidade está

| Tela | Requisito | Arquivo |
|---|---|---|
| Cardápio + detalhe do produto | RF02/RF03 | `frontend/src/app/cliente/cardapio.ts`, `cliente-layout.*` |
| Carrinho | RF03 | `cliente/carrinho.ts` |
| Entrar / criar conta | RF01, RNF03 | `cliente/login.ts` (senha com hash scrypt no backend) |
| Finalizar pedido | RF04 | `cliente/checkout.ts` |
| Acompanhar pedido (atualiza a cada 4 s) | RF05, RNF02 | `cliente/pedido.ts` |
| Minha conta e endereços | RF01 | `cliente/conta.ts`, `cliente/endereco-form.ts` |
| Kanban de pedidos | RF06 | `gestao/kanban.ts` |
| Produtos | RF07 | `gestao/produtos.ts` |
| Categorias | RF08 | `gestao/categorias.ts` |
| Histórico de vendas | RF09 | `gestao/historico.ts` |
| Cozinha | RF06, RNF02 | `cozinha/cozinha.ts` |

## Próximo passo: Postgres

Todo o acesso a dados passa por `backend/src/database/memoria.service.ts`. Para trocar pelo Postgres,
basta criar as entidades (`backend/src/common/entidades.ts` já tem os campos) com TypeORM ou Prisma e
trocar os arrays pelos repositórios em cada `*.service.ts`. Controllers e frontend não mudam.
