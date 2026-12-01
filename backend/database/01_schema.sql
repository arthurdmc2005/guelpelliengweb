-- =============================================================================
-- DarkGrill · 01_schema.sql
-- Cria as tabelas do sistema de delivery no PostgreSQL (Supabase).
--
-- ATENÇÃO: este script APAGA as tabelas existentes (DROP ... CASCADE) e
-- recria tudo vazio. Use só para montar o banco do zero (npm run db:reset).
--
-- Ordem dos scripts: 01_schema → 02_procedures → 03_seed → npm run db:seed-usuarios
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 0) Limpeza (reset)
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_finalizar_pedido(text, text, text, numeric, jsonb, text);
DROP PROCEDURE IF EXISTS sp_atualizar_status_pedido(text, text);
DROP TABLE IF EXISTS historico_status, itens_pedido, pedidos, produtos, categorias, enderecos, usuarios CASCADE;
DROP DOMAIN IF EXISTS status_pedido CASCADE;
DROP FUNCTION IF EXISTS gerar_id(text);

-- -----------------------------------------------------------------------------
-- 1) Geração de ids
-- O front-end trata todos os ids como texto (ex.: 'u1a2b3c4d', 'p7f3e9a01').
-- Mantemos o mesmo formato do novoId() que existia no back-end:
-- um prefixo + 8 caracteres hexadecimais de um UUID aleatório.
-- -----------------------------------------------------------------------------
CREATE FUNCTION gerar_id(prefixo text) RETURNS text
LANGUAGE sql VOLATILE
AS $$
  SELECT prefixo || left(replace(gen_random_uuid()::text, '-', ''), 8)
$$;

-- Os 7 status possíveis de um pedido, num tipo só (DOMAIN), usado em
-- pedidos.status e historico_status.status.
CREATE DOMAIN status_pedido AS text
  CHECK (VALUE IN ('novo', 'confirmado', 'preparo', 'pronto', 'entrega', 'entregue', 'cancelado'));

-- -----------------------------------------------------------------------------
-- 2) Usuários (clientes, gerente e cozinha)
-- A senha NUNCA é guardada: só o hash scrypt no formato 'salt:hash' (RNF03).
-- -----------------------------------------------------------------------------
CREATE TABLE usuarios (
  id          text        PRIMARY KEY DEFAULT gerar_id('u'),
  nome        text        NOT NULL CHECK (length(trim(nome)) >= 3),
  email       text        NOT NULL UNIQUE
                          CHECK (email = lower(email) AND position('@' IN email) > 1),
  tel         text        NOT NULL DEFAULT '',
  senha_hash  text        NOT NULL,
  papel       text        NOT NULL DEFAULT 'cliente'
                          CHECK (papel IN ('cliente', 'gerente', 'cozinha')),
  criado_em   timestamptz NOT NULL DEFAULT clock_timestamp()
);

-- -----------------------------------------------------------------------------
-- 3) Endereços de entrega (N por usuário, exatamente 1 "principal")
-- Os bairros atendidos são os mesmos de BAIRROS em backend/src/common/entidades.ts.
-- -----------------------------------------------------------------------------
CREATE TABLE enderecos (
  id          text        PRIMARY KEY DEFAULT gerar_id('a'),
  usuario_id  text        NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  apelido     text        NOT NULL DEFAULT 'Endereço',
  rua         text        NOT NULL CHECK (length(trim(rua)) >= 5),
  bairro      text        NOT NULL CHECK (bairro IN ('Centro', 'Palha', 'Rio Grande', 'Consolação', 'Bela Vista', 'Jardim Imperial')),
  comp        text        NOT NULL DEFAULT '',
  principal   boolean     NOT NULL DEFAULT false,
  criado_em   timestamptz NOT NULL DEFAULT clock_timestamp()
);

-- Índice único PARCIAL: só pode existir uma linha com principal = true por usuário.
CREATE UNIQUE INDEX enderecos_um_principal_por_usuario ON enderecos (usuario_id) WHERE principal;
CREATE INDEX enderecos_usuario_idx ON enderecos (usuario_id);

-- -----------------------------------------------------------------------------
-- 4) Cardápio: categorias e produtos
-- -----------------------------------------------------------------------------
CREATE TABLE categorias (
  id          text        PRIMARY KEY DEFAULT gerar_id('c'),
  nome        text        NOT NULL CHECK (length(trim(nome)) >= 3),
  ativo       boolean     NOT NULL DEFAULT true,
  ordem       integer     NOT NULL DEFAULT 0 CHECK (ordem >= 0),   -- posição no cardápio
  criado_em   timestamptz NOT NULL DEFAULT clock_timestamp()
);

CREATE TABLE produtos (
  id            text          PRIMARY KEY DEFAULT gerar_id('p'),
  nome          text          NOT NULL CHECK (length(trim(nome)) >= 3),
  descricao     text          NOT NULL DEFAULT '',
  preco         numeric(10,2) NOT NULL CHECK (preco > 0),
  -- RESTRICT: não deixa apagar uma categoria que ainda tem produtos.
  categoria_id  text          NOT NULL REFERENCES categorias (id) ON DELETE RESTRICT,
  ativo         boolean       NOT NULL DEFAULT true,               -- false = "sem estoque"
  arte          text          NOT NULL DEFAULT 'burger-classico',  -- chave da ilustração SVG
  criado_em     timestamptz   NOT NULL DEFAULT clock_timestamp()
);

CREATE INDEX produtos_categoria_idx ON produtos (categoria_id);

-- -----------------------------------------------------------------------------
-- 5) Pedidos
-- O pedido guarda uma CÓPIA da rua e do bairro: se o cliente editar ou apagar
-- o endereço depois, o pedido continua mostrando para onde foi entregue.
-- -----------------------------------------------------------------------------
CREATE TABLE pedidos (
  id            text          PRIMARY KEY DEFAULT gerar_id('o'),
  -- Número que aparece na tela (#001, #002...). Gerado pelo banco, sem repetir
  -- mesmo com dois pedidos chegando ao mesmo tempo.
  numero        integer       GENERATED ALWAYS AS IDENTITY UNIQUE,
  usuario_id    text          REFERENCES usuarios (id)  ON DELETE SET NULL,
  endereco_id   text          REFERENCES enderecos (id) ON DELETE SET NULL,
  rua           text          NOT NULL,   -- cópia de enderecos.rua no momento do pedido
  bairro        text          NOT NULL,   -- cópia de enderecos.bairro no momento do pedido
  pagamento     text          NOT NULL CHECK (pagamento IN ('pix', 'credito', 'debito', 'dinheiro')),
  troco_para    numeric(10,2) CHECK (troco_para > 0),
  status        status_pedido NOT NULL DEFAULT 'novo',
  subtotal      numeric(10,2) NOT NULL DEFAULT 0    CHECK (subtotal >= 0),
  taxa_entrega  numeric(10,2) NOT NULL DEFAULT 5.00 CHECK (taxa_entrega >= 0),
  -- Coluna calculada pelo próprio banco: nunca fica diferente de subtotal + taxa.
  total         numeric(10,2) GENERATED ALWAYS AS (subtotal + taxa_entrega) STORED,
  criado_em     timestamptz   NOT NULL DEFAULT now(),

  CONSTRAINT troco_so_em_dinheiro CHECK (troco_para IS NULL OR pagamento = 'dinheiro'),
  CONSTRAINT troco_cobre_total    CHECK (troco_para IS NULL OR troco_para >= subtotal + taxa_entrega)
);

CREATE INDEX pedidos_status_idx    ON pedidos (status);
CREATE INDEX pedidos_usuario_idx   ON pedidos (usuario_id);
CREATE INDEX pedidos_criado_em_idx ON pedidos (criado_em DESC);

-- -----------------------------------------------------------------------------
-- 6) Itens do pedido
-- Nome e preço são COPIADOS do produto: se o preço mudar amanhã, o pedido de
-- hoje continua com o valor que o cliente pagou.
-- -----------------------------------------------------------------------------
CREATE TABLE itens_pedido (
  id              bigint        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  pedido_id       text          NOT NULL REFERENCES pedidos (id) ON DELETE CASCADE,
  produto_id      text          REFERENCES produtos (id) ON DELETE SET NULL,
  nome_produto    text          NOT NULL,                              -- cópia
  preco_unitario  numeric(10,2) NOT NULL CHECK (preco_unitario > 0),   -- cópia
  quantidade      integer       NOT NULL CHECK (quantidade >= 1),
  observacao      text          NOT NULL DEFAULT '' CHECK (length(observacao) <= 140)
);

CREATE INDEX itens_pedido_pedido_idx ON itens_pedido (pedido_id);

-- -----------------------------------------------------------------------------
-- 7) Histórico de status (uma linha a cada mudança: novo, confirmado, ...)
-- É daqui que sai a linha do tempo da tela "Acompanhar pedido".
-- -----------------------------------------------------------------------------
CREATE TABLE historico_status (
  id             bigint        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  pedido_id      text          NOT NULL REFERENCES pedidos (id) ON DELETE CASCADE,
  status         status_pedido NOT NULL,
  registrado_em  timestamptz   NOT NULL DEFAULT now()
);

CREATE INDEX historico_status_pedido_idx ON historico_status (pedido_id, registrado_em);

-- -----------------------------------------------------------------------------
-- 8) Segurança no Supabase
-- O Supabase publica as tabelas do schema "public" numa API REST (PostgREST)
-- acessível com a chave "anon". Ligando o RLS sem nenhuma policy, essa API
-- não enxerga nada. O back-end NestJS conecta como dono das tabelas
-- (usuário postgres), que não é afetado pelo RLS.
-- -----------------------------------------------------------------------------
ALTER TABLE usuarios         ENABLE ROW LEVEL SECURITY;
ALTER TABLE enderecos        ENABLE ROW LEVEL SECURITY;
ALTER TABLE categorias       ENABLE ROW LEVEL SECURITY;
ALTER TABLE produtos         ENABLE ROW LEVEL SECURITY;
ALTER TABLE pedidos          ENABLE ROW LEVEL SECURITY;
ALTER TABLE itens_pedido     ENABLE ROW LEVEL SECURITY;
ALTER TABLE historico_status ENABLE ROW LEVEL SECURITY;
