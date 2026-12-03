-- =============================================================================
-- DarkGrill · 04_consultas_demo.sql
-- Consultas para a apresentação. NÃO faz parte do db:reset: rode um bloco de
-- cada vez no SQL Editor do Supabase (selecione o trecho e execute).
-- =============================================================================


-- =============================================================================
-- 1) CRUD básico (com uma categoria de teste)
-- =============================================================================

-- SELECT: cardápio ativo, na ordem das categorias
SELECT c.nome AS categoria, p.nome AS produto, p.preco
  FROM produtos p
  JOIN categorias c ON c.id = p.categoria_id
 WHERE p.ativo AND c.ativo
 ORDER BY c.ordem, p.nome;

-- INSERT: nova categoria no fim do cardápio (o id é gerado pelo banco)
INSERT INTO categorias (nome, ordem)
VALUES ('Promoções da semana', (SELECT COALESCE(MAX(ordem), -1) + 1 FROM categorias))
RETURNING id, nome, ordem;

-- UPDATE: desativar a categoria de teste
UPDATE categorias
   SET ativo = false
 WHERE nome = 'Promoções da semana'
RETURNING id, nome, ativo;

-- DELETE: remover a categoria de teste
DELETE FROM categorias
 WHERE nome = 'Promoções da semana'
RETURNING id, nome;

-- (A FK com ON DELETE RESTRICT protege categorias com produtos; este DELETE falha:)
-- DELETE FROM categorias WHERE id = 'burgers';


-- =============================================================================
-- 2) Kanban: pedidos em andamento com o cliente (JOIN) e os itens agregados
-- É a mesma ideia da consulta usada pelo back-end em GET /api/pedidos.
-- =============================================================================
SELECT p.numero,
       p.status,
       u.nome                                   AS cliente,
       p.rua || ' · ' || p.bairro               AS entrega,
       string_agg(i.quantidade || '× ' || i.nome_produto, ', ' ORDER BY i.id) AS itens,
       p.total,
       to_char(p.criado_em AT TIME ZONE 'America/Sao_Paulo', 'DD/MM HH24:MI') AS feito_em
  FROM pedidos p
  LEFT JOIN usuarios u     ON u.id = p.usuario_id
  JOIN itens_pedido i      ON i.pedido_id = p.id
 WHERE p.status IN ('novo', 'confirmado', 'preparo', 'pronto', 'entrega')
 GROUP BY p.id, u.nome
 ORDER BY array_position(ARRAY['novo', 'confirmado', 'preparo', 'pronto', 'entrega'], p.status::text),
          p.criado_em;


-- =============================================================================
-- 3) Histórico de vendas (JOIN + GROUP BY)
-- =============================================================================

-- 3a) Vendas por dia nos últimos 7 dias (cancelados não contam)
SELECT (p.criado_em AT TIME ZONE 'America/Sao_Paulo')::date AS dia,
       COUNT(*)                                             AS pedidos,
       SUM(p.total)                                         AS faturamento,
       ROUND(AVG(p.total), 2)                               AS ticket_medio
  FROM pedidos p
 WHERE p.status <> 'cancelado'
   AND p.criado_em >= now() - interval '7 days'
 GROUP BY dia
 ORDER BY dia;

-- 3b) Produtos mais vendidos (JOIN itens → pedidos → produtos → categorias)
SELECT i.nome_produto                         AS produto,
       c.nome                                 AS categoria,
       SUM(i.quantidade)                      AS unidades,
       SUM(i.quantidade * i.preco_unitario)   AS receita
  FROM itens_pedido i
  JOIN pedidos p         ON p.id = i.pedido_id
  LEFT JOIN produtos pr  ON pr.id = i.produto_id
  LEFT JOIN categorias c ON c.id = pr.categoria_id
 WHERE p.status <> 'cancelado'
 GROUP BY i.nome_produto, c.nome
 ORDER BY unidades DESC, receita DESC
 LIMIT 5;

-- 3c) Tempo médio de cada etapa (JOIN do histórico com ele mesmo)
SELECT a.status                                   AS de,
       b.status                                   AS para,
       COUNT(*)                                   AS vezes,
       date_trunc('second', AVG(b.registrado_em - a.registrado_em)) AS tempo_medio
  FROM historico_status a
  JOIN historico_status b
    ON b.pedido_id = a.pedido_id
   AND b.id = (SELECT MIN(x.id) FROM historico_status x
                WHERE x.pedido_id = a.pedido_id AND x.registrado_em > a.registrado_em)
 GROUP BY a.status, b.status
 ORDER BY tempo_medio;

-- 3d) Linha do tempo de um pedido (o "hist" que o front-end recebe)
SELECT p.numero, h.status,
       to_char(h.registrado_em AT TIME ZONE 'America/Sao_Paulo', 'DD/MM HH24:MI') AS quando
  FROM pedidos p
  JOIN historico_status h ON h.pedido_id = p.id
 WHERE p.numero = 1
 ORDER BY h.registrado_em;


-- =============================================================================
-- 4) Stored procedures
-- =============================================================================

-- 4a) Finalizar um pedido (a Ana pedindo 2 Smash Duplo + 1 suco, em dinheiro
--     com troco para R$ 100). O CALL devolve o id do pedido em p_pedido_id.
CALL sp_finalizar_pedido(
  'u-ana', 'a-ana-casa', 'dinheiro', 100,
  '[{"pid":"p3","qty":2,"obs":"Bem passado"},{"pid":"p13","qty":1}]'::jsonb,
  NULL
);

-- conferir o pedido que acabou de ser criado (cópias de endereço, nome e preço)
SELECT p.numero, p.rua, p.bairro, p.subtotal, p.taxa_entrega, p.total, p.troco_para,
       i.nome_produto, i.preco_unitario, i.quantidade
  FROM pedidos p
  JOIN itens_pedido i ON i.pedido_id = p.id
 WHERE p.numero = (SELECT MAX(numero) FROM pedidos);

-- 4b) Avançar esse pedido: novo → confirmado (UPDATE + INSERT no histórico juntos)
--     O CALL não aceita subquery como argumento, então buscamos o id antes
--     dentro de um bloco anônimo (DO). Se preferir, copie o id e use:
--     CALL sp_atualizar_status_pedido('o1a2b3c4d', 'confirmado');
DO $$
DECLARE v_id text;
BEGIN
  SELECT id INTO v_id FROM pedidos ORDER BY numero DESC LIMIT 1;
  CALL sp_atualizar_status_pedido(v_id, 'confirmado');
END;
$$;

SELECT h.status, h.registrado_em
  FROM historico_status h
 WHERE h.pedido_id = (SELECT id FROM pedidos ORDER BY numero DESC LIMIT 1)
 ORDER BY h.registrado_em;


-- =============================================================================
-- 5) ROLLBACK: um CALL que falha de propósito
-- =============================================================================

-- 5a) Antes: quantos pedidos e itens existem?
SELECT (SELECT COUNT(*) FROM pedidos)      AS pedidos,
       (SELECT COUNT(*) FROM itens_pedido) AS itens;

-- 5b) Pedido com um item válido (p1) e um produto SEM ESTOQUE (p11, Onion rings).
--     A procedure dispara: ERROR: Onion rings está sem estoque.
--     Mesmo que parte do trabalho já tivesse sido feita, tudo é desfeito.
CALL sp_finalizar_pedido(
  'u-ana', 'a-ana-casa', 'pix', NULL,
  '[{"pid":"p1","qty":1},{"pid":"p11","qty":1}]'::jsonb,
  NULL
);

-- 5c) Depois: os números são os mesmos de 5a → nada foi gravado (ROLLBACK).
SELECT (SELECT COUNT(*) FROM pedidos)      AS pedidos,
       (SELECT COUNT(*) FROM itens_pedido) AS itens;

-- 5d) Outro exemplo: cancelar um pedido já entregue.
--     ERROR: Pedido já entregue não pode ser cancelado.
--     O status continua 'entregue' e o histórico não ganha linha nova.
DO $$
DECLARE v_id text;
BEGIN
  SELECT id INTO v_id FROM pedidos WHERE status = 'entregue' ORDER BY numero LIMIT 1;
  CALL sp_atualizar_status_pedido(v_id, 'cancelado');
END;
$$;

SELECT p.numero, p.status, COUNT(h.id) AS linhas_no_historico
  FROM pedidos p
  JOIN historico_status h ON h.pedido_id = p.id
 WHERE p.id = (SELECT id FROM pedidos WHERE status = 'entregue' ORDER BY numero LIMIT 1)
 GROUP BY p.numero, p.status;

-- 5e) A mesma ideia com transação explícita (como no "mover categoria" do back-end).
--     Selecione as 4 linhas juntas; o editor mostra o resultado do último SELECT.
BEGIN;
  UPDATE categorias SET ordem = ordem + 100 WHERE id = 'burgers';
  SELECT id, ordem FROM categorias ORDER BY ordem;   -- dentro da transação: mudou
ROLLBACK;
SELECT id, ordem FROM categorias ORDER BY ordem;     -- depois do ROLLBACK: voltou
