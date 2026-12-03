-- =============================================================================
-- DarkGrill · 03_seed.sql
-- Dados de demonstração: cardápio do protótipo (index.html), clientes de
-- Diamantina e 20 pedidos espalhados pelos últimos 7 dias.
--
-- Rode DEPOIS de 01_schema.sql e 02_procedures.sql.
--
-- Senhas: os clientes daqui recebem senha_hash = '!', que não é um hash válido,
-- então NÃO conseguem fazer login. As contas de demonstração (Ana, gerente e
-- cozinha) recebem a senha de verdade pelo script TypeScript
-- "npm run db:seed-usuarios", que usa o mesmo hashSenha (scrypt) do back-end.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1) Categorias (mesmos ids do protótipo), na ordem do cardápio
-- -----------------------------------------------------------------------------
INSERT INTO categorias (id, nome, ativo, ordem) VALUES
  ('burgers',    'Burgers na brasa', true, 0),
  ('combos',     'Combos',           true, 1),
  ('acomp',      'Acompanhamentos',  true, 2),
  ('bebidas',    'Bebidas',          true, 3),
  ('sobremesas', 'Sobremesas',       true, 4);

-- -----------------------------------------------------------------------------
-- 2) Os 15 produtos do protótipo (Onion rings começa "sem estoque")
-- -----------------------------------------------------------------------------
INSERT INTO produtos (id, nome, descricao, preco, categoria_id, ativo, arte) VALUES
  ('p1',  'Dark Clássico',              'Pão brioche, blend bovino 160 g na brasa, queijo prato, alface, tomate e molho da casa.', 29.90, 'burgers',    true,  'burger-classico'),
  ('p2',  'Brasa Bacon',                'Blend 160 g, cheddar cremoso, bacon crocante e cebola caramelizada.',                    34.90, 'burgers',    true,  'burger-bacon'),
  ('p3',  'Smash Duplo',                'Dois smash de 90 g, queijo americano duplo, picles e molho especial.',                   32.90, 'burgers',    true,  'burger-duplo'),
  ('p4',  'Chama Picante',              'Blend 160 g, queijo pepper jack, jalapeño, alface e maionese de chipotle.',              33.90, 'burgers',    true,  'burger-picante'),
  ('p5',  'Mineirinho na Brasa',        'Blend 180 g, queijo canastra derretido, cebola crispy e geleia de pimenta.',             37.90, 'burgers',    true,  'burger-canastra'),
  ('p6',  'Veggie na Brasa',            'Burger de grão-de-bico, queijo coalho, tomate confitado e rúcula.',                      30.90, 'burgers',    true,  'burger-veggie'),
  ('p7',  'Combo Clássico',             'Dark Clássico + batata rústica média + refrigerante lata.',                              42.90, 'combos',     true,  'combo-classico'),
  ('p8',  'Combo Bacon',                'Brasa Bacon + batata rústica média + refrigerante lata.',                                47.90, 'combos',     true,  'combo-bacon'),
  ('p9',  'Batata rústica',             'Porção média com páprica defumada e maionese verde.',                                    14.90, 'acomp',      true,  'batata'),
  ('p10', 'Batata cheddar e bacon',     'Porção média coberta com cheddar cremoso e bacon em cubos.',                             21.90, 'acomp',      true,  'batata-cheddar'),
  ('p11', 'Onion rings',                'Anéis de cebola empanados com molho barbecue.',                                          16.90, 'acomp',      false, 'onion'),
  ('p12', 'Refrigerante lata',          'Lata 350 ml. Pergunte os sabores disponíveis.',                                           6.50, 'bebidas',    true,  'refri'),
  ('p13', 'Suco natural',               'Copo 400 ml de laranja, maracujá ou limão.',                                              9.90, 'bebidas',    true,  'suco'),
  ('p14', 'Milkshake de doce de leite', 'Copo 400 ml com chantilly.',                                                             16.90, 'bebidas',    true,  'shake'),
  ('p15', 'Brownie com sorvete',        'Brownie quente com bola de sorvete de creme e calda de chocolate.',                      15.90, 'sobremesas', true,  'brownie');

-- O cardápio lista os produtos por ordem de cadastro (criado_em). Como os 15
-- entraram no mesmo INSERT, damos a eles datas de cadastro 30 dias atrás,
-- 1 segundo de distância um do outro, na ordem do protótipo (p1, p2, ..., p15).
-- Produtos cadastrados depois pelo sistema aparecem no fim.
UPDATE produtos SET criado_em = now() - interval '30 days' + (substring(id FROM 2)::int * interval '1 second');

-- -----------------------------------------------------------------------------
-- 3) Clientes (senha bloqueada '!', ver cabeçalho)
-- A Ana já nasce aqui (para ter pedidos antigos); o db:seed-usuarios só grava
-- a senha dela.
-- -----------------------------------------------------------------------------
INSERT INTO usuarios (id, nome, email, tel, senha_hash, papel) VALUES
  ('u-ana',      'Ana Souza',       'ana.souza@email.com', '(38) 99876-5432', '!', 'cliente'),
  ('u-marcos',   'Marcos Vieira',   'marcos@email.com',    '(38) 99812-4410', '!', 'cliente'),
  ('u-beatriz',  'Beatriz Nunes',   'bia@email.com',       '(38) 99733-2051', '!', 'cliente'),
  ('u-thiago',   'Thiago Martins',  'thiago@email.com',    '(38) 99904-7781', '!', 'cliente'),
  ('u-larissa',  'Larissa Gomes',   'larissa@email.com',   '(38) 99851-0093', '!', 'cliente'),
  ('u-gustavo',  'Gustavo Ramos',   'gustavo@email.com',   '(38) 99760-3318', '!', 'cliente'),
  ('u-patricia', 'Patrícia Lopes',  'patricia@email.com',  '(38) 99822-6604', '!', 'cliente'),
  ('u-eduardo',  'Eduardo Melo',    'edu@email.com',       '(38) 99915-2287', '!', 'cliente'),
  ('u-renata',   'Renata Cardoso',  'renata@email.com',    '(38) 99781-9942', '!', 'cliente'),
  ('u-felipe',   'Felipe Araújo',   'felipe@email.com',    '(38) 99866-1175', '!', 'cliente'),
  ('u-sofia',    'Sofia Ribeiro',   'sofia@email.com',     '(38) 99742-5530', '!', 'cliente'),
  ('u-daniel',   'Daniel Freitas',  'daniel@email.com',    '(38) 99928-4016', '!', 'cliente'),
  ('u-lucas',    'Lucas Pereira',   'lucas@email.com',     '(38) 99803-6629', '!', 'cliente'),
  ('u-juliana',  'Juliana Costa',   'juliana@email.com',   '(38) 99771-8854', '!', 'cliente'),
  ('u-rafael',   'Rafael Lima',     'rafael@email.com',    '(38) 99890-3342', '!', 'cliente'),
  ('u-camila',   'Camila Rocha',    'camila@email.com',    '(38) 99725-1168', '!', 'cliente'),
  ('u-pedro',    'Pedro Alves',     'pedro@email.com',     '(38) 99847-7203', '!', 'cliente'),
  ('u-fernanda', 'Fernanda Dias',   'fernanda@email.com',  '(38) 99936-5891', '!', 'cliente');

-- -----------------------------------------------------------------------------
-- 4) Endereços em Diamantina (MG)
-- -----------------------------------------------------------------------------
INSERT INTO enderecos (id, usuario_id, apelido, rua, bairro, comp, principal) VALUES
  ('a-ana-casa',  'u-ana',      'Casa',     'Rua da Glória, 215',      'Centro',          'Casa azul, portão de madeira', true),
  ('a-ana-trab',  'u-ana',      'Trabalho', 'Rua Direita, 88',         'Centro',          'Sala 3',                       false),
  ('a-marcos',    'u-marcos',   'Casa',     'Rua do Bonfim, 40',       'Palha',           '',                             true),
  ('a-beatriz',   'u-beatriz',  'Casa',     'Av. Silva Xavier, 310',   'Rio Grande',      'Apto 201',                     true),
  ('a-thiago',    'u-thiago',   'Casa',     'Rua Macau do Meio, 12',   'Consolação',      '',                             true),
  ('a-larissa',   'u-larissa',  'Casa',     'Rua das Mercês, 77',      'Bela Vista',      '',                             true),
  ('a-gustavo',   'u-gustavo',  'Casa',     'Rua Direita, 150',        'Centro',          'Sobrado',                      true),
  ('a-patricia',  'u-patricia', 'Casa',     'Rua Quitanda, 9',         'Palha',           '',                             true),
  ('a-eduardo',   'u-eduardo',  'Casa',     'Rua das Flores, 201',     'Jardim Imperial', 'Casa 2',                       true),
  ('a-renata',    'u-renata',   'Casa',     'Rua Campos Carvalho, 45', 'Centro',          '',                             true),
  ('a-felipe',    'u-felipe',   'Casa',     'Rua São Francisco, 18',   'Rio Grande',      '',                             true),
  ('a-sofia',     'u-sofia',    'Casa',     'Rua do Amparo, 66',       'Consolação',      'Fundos',                       true),
  ('a-daniel',    'u-daniel',   'Casa',     'Rua Bela Vista, 302',     'Bela Vista',      '',                             true),
  ('a-lucas',     'u-lucas',    'Casa',     'Rua do Rosário, 31',      'Palha',           '',                             true),
  ('a-juliana',   'u-juliana',  'Casa',     'Rua da Glória, 98',       'Centro',          'Apto 4',                       true),
  ('a-rafael',    'u-rafael',   'Casa',     'Av. Sílvio Felício, 210', 'Rio Grande',      '',                             true),
  ('a-camila',    'u-camila',   'Casa',     'Rua Direita, 402',        'Consolação',      '',                             true),
  ('a-pedro',     'u-pedro',    'Casa',     'Rua Macau de Baixo, 55',  'Centro',          '',                             true),
  ('a-fernanda',  'u-fernanda', 'Casa',     'Rua do Contorno, 140',    'Bela Vista',      'Portão verde',                 true);

-- -----------------------------------------------------------------------------
-- 5) 20 pedidos nos últimos 7 dias
-- Cada pedido é criado pela própria sp_finalizar_pedido (mesmas validações,
-- cópias e cálculo de total do sistema). Depois o bloco "volta no tempo":
-- ajusta criado_em e grava o histórico com horários no passado, avançando
-- etapa por etapa até o status final.
--
-- Distribuição: 9 entregues, 2 cancelados, 2 em entrega, 1 pronto,
-- 2 em preparo, 2 confirmados e 2 novos. Os ativos são de hoje.
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  r          record;
  v_id       text;
  v_inicio   timestamptz;
  v_passo    interval;
  v_etapas   integer;
  v_fluxo    text[] := ARRAY['novo', 'confirmado', 'preparo', 'pronto', 'entrega', 'entregue'];
  i          integer;
BEGIN
  FOR r IN
    SELECT *
      FROM (VALUES
        -- cliente,      endereço,      pagamento,  troco, itens,                                                                                   status final,  há quanto tempo
        ('u-ana',      'a-ana-casa',  'pix',      NULL::numeric, '[{"pid":"p1","qty":2,"obs":"Um sem tomate"},{"pid":"p9","qty":1},{"pid":"p12","qty":2}]'::jsonb, 'entregue',  interval '6 days 3 hours'),
        ('u-marcos',   'a-marcos',    'credito',  NULL,  '[{"pid":"p8","qty":1}]',                                                                    'entregue',  interval '6 days 1 hour'),
        ('u-beatriz',  'a-beatriz',   'debito',   NULL,  '[{"pid":"p4","qty":1},{"pid":"p14","qty":1}]',                                              'cancelado', interval '5 days 22 hours'),
        ('u-thiago',   'a-thiago',    'dinheiro', 100,   '[{"pid":"p3","qty":2},{"pid":"p9","qty":1}]',                                               'entregue',  interval '5 days 3 hours'),
        ('u-larissa',  'a-larissa',   'pix',      NULL,  '[{"pid":"p6","qty":1},{"pid":"p13","qty":1}]',                                              'entregue',  interval '4 days 23 hours'),
        ('u-ana',      'a-ana-trab',  'credito',  NULL,  '[{"pid":"p7","qty":1},{"pid":"p13","qty":1,"obs":"Suco de maracujá"}]',                     'entregue',  interval '4 days 4 hours'),
        ('u-gustavo',  'a-gustavo',   'credito',  NULL,  '[{"pid":"p7","qty":2}]',                                                                    'entregue',  interval '3 days 21 hours'),
        ('u-patricia', 'a-patricia',  'pix',      NULL,  '[{"pid":"p5","qty":1},{"pid":"p15","qty":1}]',                                              'entregue',  interval '3 days 2 hours'),
        ('u-ana',      'a-ana-casa',  'debito',   NULL,  '[{"pid":"p2","qty":1},{"pid":"p10","qty":1}]',                                              'cancelado', interval '2 days 22 hours'),
        ('u-renata',   'a-renata',    'pix',      NULL,  '[{"pid":"p1","qty":1},{"pid":"p12","qty":1}]',                                              'entregue',  interval '2 days 1 hour'),
        ('u-daniel',   'a-daniel',    'dinheiro', 80,    '[{"pid":"p4","qty":2}]',                                                                    'entregue',  interval '1 day 2 hours'),
        ('u-lucas',    'a-lucas',     'pix',      NULL,  '[{"pid":"p6","qty":1},{"pid":"p13","qty":1}]',                                              'entrega',   interval '38 minutes'),
        ('u-sofia',    'a-sofia',     'pix',      NULL,  '[{"pid":"p8","qty":1},{"pid":"p15","qty":1}]',                                              'entrega',   interval '32 minutes'),
        ('u-juliana',  'a-juliana',   'credito',  NULL,  '[{"pid":"p2","qty":1},{"pid":"p9","qty":1}]',                                               'pronto',    interval '25 minutes'),
        ('u-rafael',   'a-rafael',    'dinheiro', 150,   '[{"pid":"p1","qty":3,"obs":"Um deles sem tomate"}]',                                        'preparo',   interval '16 minutes'),
        ('u-camila',   'a-camila',    'debito',   NULL,  '[{"pid":"p5","qty":1},{"pid":"p12","qty":1}]',                                              'preparo',   interval '11 minutes'),
        ('u-pedro',    'a-pedro',     'pix',      NULL,  '[{"pid":"p3","qty":2,"obs":"Smash bem passado"},{"pid":"p10","qty":1}]',                    'confirmado', interval '6 minutes'),
        ('u-felipe',   'a-felipe',    'credito',  NULL,  '[{"pid":"p3","qty":1},{"pid":"p13","qty":1}]',                                              'confirmado', interval '5 minutes'),
        ('u-fernanda', 'a-fernanda',  'credito',  NULL,  '[{"pid":"p5","qty":1},{"pid":"p12","qty":1}]',                                              'novo',      interval '2 minutes'),
        ('u-eduardo',  'a-eduardo',   'debito',   NULL,  '[{"pid":"p2","qty":1},{"pid":"p10","qty":1}]',                                              'novo',      interval '1 minute')
      ) AS t(usuario, endereco, pagamento, troco, itens, status_final, atras)
     ORDER BY atras DESC   -- mais antigos primeiro → número do pedido cresce com o tempo
  LOOP
    -- cria o pedido pela procedure (status 'novo')
    v_id := NULL;
    CALL sp_finalizar_pedido(r.usuario, r.endereco, r.pagamento, r.troco, r.itens, v_id);

    -- volta no tempo: data de criação e linha 'novo' do histórico
    v_inicio := now() - r.atras;
    UPDATE pedidos          SET criado_em     = v_inicio WHERE id        = v_id;
    UPDATE historico_status SET registrado_em = v_inicio WHERE pedido_id = v_id;

    IF r.status_final = 'cancelado' THEN
      -- cancelado 6 minutos depois de feito
      INSERT INTO historico_status (pedido_id, status, registrado_em)
      VALUES (v_id, 'cancelado', v_inicio + interval '6 minutes');
    ELSE
      -- avança etapa por etapa (no máximo 8 min cada; nos pedidos de hoje,
      -- o tempo disponível é dividido entre as etapas)
      v_etapas := array_position(v_fluxo, r.status_final) - 1;
      v_passo  := least(interval '8 minutes', r.atras / greatest(v_etapas, 1));
      FOR i IN 2 .. v_etapas + 1 LOOP
        INSERT INTO historico_status (pedido_id, status, registrado_em)
        VALUES (v_id, v_fluxo[i], v_inicio + v_passo * (i - 1));
      END LOOP;
    END IF;

    UPDATE pedidos SET status = r.status_final WHERE id = v_id;
  END LOOP;
END;
$$;
