-- =============================================================================
-- DarkGrill · 02_procedures.sql
-- Stored procedures em PL/pgSQL.
--
-- PL/pgSQL é a linguagem procedural do PostgreSQL, o equivalente ao
-- Transact-SQL (T-SQL) do SQL Server:
--   T-SQL                              PL/pgSQL
--   CREATE PROCEDURE ... AS BEGIN      CREATE PROCEDURE ... LANGUAGE plpgsql AS $$ BEGIN
--   EXEC sp_nome @a, @b OUTPUT         CALL sp_nome(a, b)        (parâmetro INOUT)
--   DECLARE @x INT                     DECLARE x integer;
--   THROW / RAISERROR                  RAISE EXCEPTION
--   BEGIN TRAN ... COMMIT / ROLLBACK   o CALL inteiro é atômico: se qualquer
--   (dentro de TRY/CATCH)              linha disparar RAISE EXCEPTION, TUDO o
--                                      que a procedure fez é desfeito (ROLLBACK)
--
-- Os erros usam ERRCODE + HINT para o back-end saber o que responder:
--   ERRCODE '22023' (valor inválido) → HTTP 400; o HINT diz qual campo do
--                                      formulário destacar (ex.: 'pay', 'troco')
--   ERRCODE 'P0002' (não encontrado) → HTTP 404
-- =============================================================================

-- -----------------------------------------------------------------------------
-- sp_finalizar_pedido
-- Cria um pedido completo numa única transação:
--   1. valida cliente, endereço, forma de pagamento e itens
--   2. calcula subtotal, taxa e total
--   3. insere o pedido com a CÓPIA da rua e do bairro do endereço
--   4. insere os itens com a CÓPIA do nome e do preço atual de cada produto
--   5. grava 'novo' no histórico de status
-- p_itens: '[{"pid":"p1","qty":2,"obs":"sem tomate"}, ...]'
-- p_pedido_id (INOUT): devolve o id do pedido criado.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE PROCEDURE sp_finalizar_pedido(
  p_usuario_id   text,
  p_endereco_id  text,
  p_pagamento    text,
  p_troco        numeric,
  p_itens        jsonb,
  INOUT p_pedido_id text DEFAULT NULL
)
LANGUAGE plpgsql
AS $$
DECLARE
  v_endereco  enderecos%ROWTYPE;
  v_item      record;
  v_subtotal  numeric(10,2) := 0;
  v_taxa      numeric(10,2) := 5.00;   -- mesma TAXA_ENTREGA do back-end
  v_total     numeric(10,2);
  v_troco     numeric(10,2);
BEGIN
  -- 1) Cliente precisa existir
  PERFORM 1 FROM usuarios WHERE id = p_usuario_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Entre na sua conta para pedir.'
      USING ERRCODE = '22023', HINT = 'usuarioId';
  END IF;

  -- 2) Endereço precisa existir E pertencer a esse cliente
  SELECT * INTO v_endereco
    FROM enderecos
   WHERE id = p_endereco_id AND usuario_id = p_usuario_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Escolha ou cadastre um endereço de entrega.'
      USING ERRCODE = '22023', HINT = 'enderecoId';
  END IF;

  -- 3) Forma de pagamento
  IF p_pagamento IS NULL OR p_pagamento NOT IN ('pix', 'credito', 'debito', 'dinheiro') THEN
    RAISE EXCEPTION 'Escolha a forma de pagamento.'
      USING ERRCODE = '22023', HINT = 'pay';
  END IF;

  -- 4) Itens: pelo menos um, produto existente, ativo e quantidade >= 1
  IF p_itens IS NULL OR jsonb_typeof(p_itens) <> 'array' OR jsonb_array_length(p_itens) = 0 THEN
    RAISE EXCEPTION 'O pedido precisa de pelo menos um item.' USING ERRCODE = '22023';
  END IF;

  FOR v_item IN
    SELECT e.item ->> 'pid'               AS pid,
           (e.item ->> 'qty')::numeric    AS qty,
           pr.id                          AS produto_id,
           pr.nome,
           pr.preco,
           pr.ativo
      FROM jsonb_array_elements(p_itens) AS e(item)
      LEFT JOIN produtos pr ON pr.id = e.item ->> 'pid'
  LOOP
    IF v_item.produto_id IS NULL THEN
      RAISE EXCEPTION 'Produto % não encontrado(a).', v_item.pid USING ERRCODE = 'P0002';
    END IF;
    IF NOT v_item.ativo THEN
      RAISE EXCEPTION '% está sem estoque.', v_item.nome USING ERRCODE = '22023';
    END IF;
    IF v_item.qty IS NULL OR v_item.qty < 1 OR v_item.qty <> trunc(v_item.qty) THEN
      RAISE EXCEPTION 'Quantidade inválida.' USING ERRCODE = '22023';
    END IF;
    v_subtotal := v_subtotal + v_item.preco * v_item.qty;
  END LOOP;

  -- 5) Totais e troco (troco só existe para pagamento em dinheiro)
  v_total := v_subtotal + v_taxa;
  v_troco := CASE WHEN p_pagamento = 'dinheiro' THEN p_troco END;
  IF v_troco IS NOT NULL AND v_troco < v_total THEN
    RAISE EXCEPTION 'O troco deve ser para um valor maior que R$ %.',
                    replace(to_char(v_total, 'FM999990.00'), '.', ',')
      USING ERRCODE = '22023', HINT = 'troco';
  END IF;

  -- 6) Pedido, com a cópia da rua e do bairro
  INSERT INTO pedidos (usuario_id, endereco_id, rua, bairro, pagamento, troco_para, subtotal, taxa_entrega)
  VALUES (p_usuario_id, v_endereco.id, v_endereco.rua, v_endereco.bairro, p_pagamento, v_troco, v_subtotal, v_taxa)
  RETURNING id INTO p_pedido_id;

  -- 7) Itens, com a cópia do nome e do preço de agora (na ordem do carrinho)
  INSERT INTO itens_pedido (pedido_id, produto_id, nome_produto, preco_unitario, quantidade, observacao)
  SELECT p_pedido_id,
         pr.id,
         pr.nome,
         pr.preco,
         (e.item ->> 'qty')::integer,
         left(coalesce(trim(e.item ->> 'obs'), ''), 140)
    FROM jsonb_array_elements(p_itens) WITH ORDINALITY AS e(item, n)
    JOIN produtos pr ON pr.id = e.item ->> 'pid'
   ORDER BY e.n;

  -- 8) Primeira linha do histórico
  INSERT INTO historico_status (pedido_id, status) VALUES (p_pedido_id, 'novo');
END;
$$;

-- -----------------------------------------------------------------------------
-- sp_atualizar_status_pedido
-- Muda o status de um pedido e registra no histórico, as duas coisas juntas.
-- Regras de transição:
--   - 'entregue' e 'cancelado' são finais: depois deles nada muda;
--   - entre os demais (novo, confirmado, preparo, pronto, entrega) pode
--     avançar ou voltar (o Kanban permite arrastar o cartão para qualquer coluna);
--   - não pode "mudar" para o status em que o pedido já está.
-- SELECT ... FOR UPDATE trava a linha do pedido até o fim da transação:
-- se a cozinha e a gestão clicarem ao mesmo tempo, um espera o outro.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE PROCEDURE sp_atualizar_status_pedido(
  p_pedido_id    text,
  p_novo_status  text
)
LANGUAGE plpgsql
AS $$
DECLARE
  v_atual text;
BEGIN
  IF p_novo_status IS NULL
     OR p_novo_status NOT IN ('novo', 'confirmado', 'preparo', 'pronto', 'entrega', 'entregue', 'cancelado') THEN
    RAISE EXCEPTION 'Status inválido.' USING ERRCODE = '22023', HINT = 'status';
  END IF;

  SELECT status INTO v_atual FROM pedidos WHERE id = p_pedido_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pedido não encontrado(a).' USING ERRCODE = 'P0002';
  END IF;

  IF v_atual = p_novo_status THEN
    RAISE EXCEPTION 'O pedido já está com este status.' USING ERRCODE = '22023';
  END IF;
  IF v_atual = 'entregue' AND p_novo_status = 'cancelado' THEN
    RAISE EXCEPTION 'Pedido já entregue não pode ser cancelado.' USING ERRCODE = '22023';
  END IF;
  IF v_atual = 'entregue' THEN
    RAISE EXCEPTION 'Pedido já entregue não muda mais de status.' USING ERRCODE = '22023';
  END IF;
  IF v_atual = 'cancelado' THEN
    RAISE EXCEPTION 'Pedido cancelado não pode ser reaberto.' USING ERRCODE = '22023';
  END IF;

  UPDATE pedidos SET status = p_novo_status WHERE id = p_pedido_id;
  INSERT INTO historico_status (pedido_id, status) VALUES (p_pedido_id, p_novo_status);
END;
$$;
