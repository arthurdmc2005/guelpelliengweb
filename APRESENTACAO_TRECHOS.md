# DarkGrill: trechos de código para os slides

Cada trecho foi copiado do código atual e tem no máximo 20 linhas. Onde foi preciso cortar,
o corte aparece como `// …` (TypeScript) ou `-- …` (SQL), e o arquivo completo está nas
linhas indicadas.

---

## 1. Conexão com o banco

**`backend/src/database/conexao.ts`, linhas 53–73** (sem os comentários)

```ts
export function criarPool() {
  carregarEnv();
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL não definida. Coloque a URL do Supabase no arquivo .env.');
  // …
  pg.types.setTypeParser(1700, (valor) => parseFloat(valor));

  return new pg.Pool({
    connectionString: semSslmode(url),
    // …
    ssl: process.env.DATABASE_SSL === 'disable' ? false : { rejectUnauthorized: false },
    max: Number(process.env.DB_POOL_MAX ?? 5),
    idleTimeoutMillis: 10_000, // fecha conexões paradas há mais de 10 s
    connectionTimeoutMillis: 10_000, // desiste se o banco não responder em 10 s
  });
}
```

- **Pool:** mantém algumas conexões abertas e empresta uma para cada consulta.
- **SSL:** obrigatório no Supabase.
- **`setTypeParser(1700, …)`:** converte `NUMERIC` (os preços) de texto para número.

**`backend/src/database/db.service.ts`, linhas 40–56**: o método que todos os services usam

```ts
  private _pool?: pg.Pool;
  private get pool() {
    return (this._pool ??= criarPool());
  }
  // …
  async query<T extends pg.QueryResultRow = any>(sql: string, params: unknown[] = []): Promise<T[]> {
    try {
      const resultado = await this.pool.query<T>(sql, params);
      return resultado.rows;
    } catch (e) {
      throw traduzirErro(e);
    }
  }
```

O SQL e os valores vão separados (`$1, $2...`), o que protege contra SQL injection.

---

## 2. SELECT, INSERT, UPDATE e DELETE

Todos estão em **`backend/src/produtos/produtos.service.ts`**, usados pela tela **Gestão › Produtos**
(o SELECT também alimenta o cardápio do cliente). A constante `COLUNAS` (linha 36) é
`'id, nome, descricao AS "desc", preco, categoria_id AS cat, ativo, arte AS art'`.

### SELECT: cardápio e busca de produtos (linhas 43–56)

```ts
  listar(f: FiltroProdutos = {}) {
    const q = (f.q ?? '').trim();
    const cat = f.cat && f.cat !== 'todas' ? f.cat : null;
    const ativo = f.status === 'ativos' ? true : f.status === 'inativos' ? false : null;
    return this.db.query<Produto>(
      `SELECT ${COLUNAS}
         FROM produtos
        WHERE ($1::text    IS NULL OR categoria_id = $1)
          AND ($2::boolean IS NULL OR ativo = $2)
          AND ($3::text    IS NULL OR nome ILIKE '%' || $3 || '%')
        ORDER BY criado_em, id`,
      [cat, ativo, q ? escaparLike(q) : null],
    );
  }
```

Funcionalidade: `GET /api/produtos`. É o cardápio do cliente e a lista da gestão, com a busca
por nome e os filtros de categoria e de "ativos/esgotados".

### INSERT: cadastrar produto (linhas 76–85)

```ts
  async criar(dto: ProdutoDto): Promise<Produto> {
    const { nome, preco } = await this.validarDto(dto, false);
    const [p] = await this.db.query<Produto>(
      `INSERT INTO produtos (nome, descricao, preco, categoria_id, arte, ativo)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING ${COLUNAS}`,
      [nome, texto(dto.desc), preco, dto.cat, dto.art || 'burger-classico', dto.ativo ?? true],
    );
    return p;
  }
```

Funcionalidade: botão **"Novo produto"** (`POST /api/produtos`). O id é gerado pelo banco e
devolvido pelo `RETURNING`.

### UPDATE: editar produto (linhas 87–111)

```ts
  async atualizar(id: string, dto: ProdutoDto): Promise<Produto> {
    await this.buscar(id);
    const { nome, preco } = await this.validarDto(dto, true);
    // Campo que não veio no PATCH vai como null e o COALESCE mantém o valor atual.
    const [p] = await this.db.query<Produto>(
      `UPDATE produtos
          SET nome         = COALESCE($2, nome),
              preco        = COALESCE($3, preco),
              categoria_id = COALESCE($4, categoria_id),
              descricao    = COALESCE($5, descricao),
              arte         = COALESCE($6, arte),
              ativo        = COALESCE($7, ativo)
        WHERE id = $1
       RETURNING ${COLUNAS}`,
      [
        // … id e os 6 campos (null quando o campo não foi enviado)
      ],
    );
    return existe(p, 'Produto');
  }
```

Funcionalidade: **editar produto** e o botão **"esgotado/disponível"** (`PATCH /api/produtos/:id`).

### DELETE: excluir produto (linhas 114–118)

```ts
  async remover(id: string) {
    const [p] = await this.db.query('DELETE FROM produtos WHERE id = $1 RETURNING id', [id]);
    existe(p, 'Produto');
    return { ok: true };
  }
```

Funcionalidade: botão **"Excluir"** (`DELETE /api/produtos/:id`). Se nenhuma linha voltar, a
API responde 404. Os pedidos antigos continuam com o nome e o preço copiados.

---

## 3. A consulta com JOIN do Kanban

**`backend/src/pedidos/pedidos.service.ts`, linhas 41–77**

```ts
const consultaPedidos = (filtro: string, ordem = 'ORDER BY p.criado_em DESC, p.numero DESC') => `
  SELECT p.id,
         COALESCE(u.nome, 'Cliente removido')         AS cliente,
         p.status,
         p.total,
         COALESCE(
           jsonb_agg(jsonb_build_object(
             'nome',  ip.nome_produto,        -- nome copiado no momento do pedido
             'preco', ip.preco_unitario,      -- preço copiado no momento do pedido
             'art',   COALESCE(pr.arte, 'burger-classico')
           ) ORDER BY ip.id) FILTER (WHERE ip.id IS NOT NULL),
           '[]'::jsonb)                               AS itens,
         -- … (demais colunas e o "hist", subconsulta em historico_status)
    FROM pedidos p
    LEFT JOIN usuarios     u  ON u.id  = p.usuario_id
    LEFT JOIN itens_pedido ip ON ip.pedido_id = p.id
    LEFT JOIN produtos     pr ON pr.id = ip.produto_id
   WHERE ${filtro}
   GROUP BY p.id, u.id
   ${ordem}`;
```

- **JOIN das 4 tabelas:** `pedidos`, `usuarios`, `itens_pedido` e `produtos`.
- **GROUP BY:** junta as várias linhas de itens de volta em um pedido; o `jsonb_agg` monta a lista de itens de cada cartão do Kanban.
- **Onde é usada:** no Kanban, na cozinha, no acompanhamento do cliente e no histórico.

---

## 4. A procedure `sp_finalizar_pedido`

**`backend/database/02_procedures.sql`, linhas 33–129** (completa no arquivo). Aqui ela aparece em duas partes.

### 4a. Parâmetros e validação (linhas 33–65)

```sql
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
-- … DECLARE v_endereco, v_item, v_subtotal, v_taxa := 5.00, v_total, v_troco
BEGIN
  SELECT * INTO v_endereco
    FROM enderecos
   WHERE id = p_endereco_id AND usuario_id = p_usuario_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Escolha ou cadastre um endereço de entrega.'
      USING ERRCODE = '22023', HINT = 'enderecoId';
  END IF;
  -- … mesma ideia para cliente, forma de pagamento e lista de itens vazia
```

### 4b. Itens, totais e gravação (linhas 78–129)

```sql
  FOR v_item IN
    -- … SELECT dos itens do JSON com LEFT JOIN em produtos
  LOOP
    IF NOT v_item.ativo THEN
      RAISE EXCEPTION '% está sem estoque.', v_item.nome USING ERRCODE = '22023';
    END IF;
    v_subtotal := v_subtotal + v_item.preco * v_item.qty;
  END LOOP;
  -- … v_total := v_subtotal + v_taxa; e a validação do troco
  INSERT INTO pedidos (usuario_id, endereco_id, rua, bairro, pagamento, troco_para, subtotal, taxa_entrega)
  VALUES (p_usuario_id, v_endereco.id, v_endereco.rua, v_endereco.bairro, p_pagamento, v_troco, v_subtotal, v_taxa)
  RETURNING id INTO p_pedido_id;
  INSERT INTO itens_pedido (pedido_id, produto_id, nome_produto, preco_unitario, quantidade, observacao)
  -- … SELECT p_pedido_id, pr.id, pr.nome, pr.preco, quantidade, observação
    FROM jsonb_array_elements(p_itens) WITH ORDINALITY AS e(item, n)
    JOIN produtos pr ON pr.id = e.item ->> 'pid'
   ORDER BY e.n;
  INSERT INTO historico_status (pedido_id, status) VALUES (p_pedido_id, 'novo');
END;
$$;
```

- **Equivalente em T-SQL:** PL/pgSQL faz o papel do Transact-SQL.
- **Atomicidade:** o `CALL` roda inteiro numa transação, e qualquer `RAISE EXCEPTION` desfaz tudo (ROLLBACK).
- **Cópias:** o pedido guarda a rua e o bairro do endereço, e cada item guarda o nome e o preço do produto naquele momento.

---

## 5. O back-end chamando a procedure (CALL)

**`backend/src/pedidos/pedidos.service.ts`, linhas 192–201**

```ts
  async criar(dto: CriarPedidoDto) {
    validar({ pay: !PAGAMENTOS.includes(dto.pay as Pagamento) && 'Escolha a forma de pagamento.' });
    const itens = this.normalizarItens(dto.itens);
    const troco = this.trocoNum(dto.pay!, dto.troco);
    const [r] = await this.db.query<{ p_pedido_id: string }>(
      'CALL sp_finalizar_pedido($1, $2, $3, $4::numeric, $5::jsonb, NULL)',
      [dto.usuarioId ?? null, dto.enderecoId ?? null, dto.pay, troco, JSON.stringify(itens)],
    );
    return this.buscar(r.p_pedido_id);
  }
```

- **Origem:** botão **"Confirmar pedido"** no checkout (`POST /api/pedidos`).
- **Parâmetros:** os itens do carrinho vão como JSON (`$5::jsonb`).
- **Retorno:** o parâmetro `INOUT` volta como a coluna `p_pedido_id`, e o front usa esse id para abrir a tela de acompanhamento.

---

## 6. Transação explícita no cadastro (BEGIN, COMMIT, ROLLBACK)

**`backend/src/usuarios/usuarios.service.ts`, linhas 59–88**

```ts
    const conexao = await this.db.conectar(); // as duas inserções usam ESTA conexão
    try {
      await conexao.query('BEGIN');
      const { rows } = await conexao.query<UsuarioPublico>(
        `INSERT INTO usuarios (nome, email, tel, senha_hash, papel)
         VALUES ($1, $2, $3, $4, 'cliente')
         RETURNING ${COLUNAS}`,
        [nome, email, tel, hashSenha(senha)],
      );
      const u = rows[0];
        await conexao.query(
          `INSERT INTO enderecos (usuario_id, apelido, rua, bairro, comp, principal)
           VALUES ($1, $2, $3, $4, $5, true)`,
          [u.id, texto(end.apelido) || 'Casa', rua, bairro, texto(end.comp)],
        );
      await conexao.query('COMMIT'); // grava cliente + endereço de uma vez
    } catch (e) {
      await conexao.query('ROLLBACK').catch(() => undefined); // desfaz o INSERT do cliente também
      throw traduzirErro(e);
    } // … finally: conexao.release() devolve a conexão ao pool
```

- **Origem:** formulário **"Criar conta"**, com o primeiro endereço (`POST /api/auth/cadastro`).
- **Mesma conexão:** a transação só vale dentro de uma conexão, então as duas inserções usam a mesma.
- **ROLLBACK:** se o INSERT do endereço falhar, o cliente que já tinha sido inserido é apagado. Isso foi testado no Supabase: depois do ROLLBACK, o e-mail de teste não existia no banco.
