import { Injectable } from '@nestjs/common';
import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto';
import type { Categoria, Endereco, Pedido, Produto, StatusPedido, Usuario } from '../common/entidades.js';
import { FLUXO } from '../common/entidades.js';
import { novoId } from '../common/util.js';

export function hashSenha(senha: string) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(senha, salt, 32).toString('hex')}`;
}
export function conferirSenha(senha: string, hash: string) {
  const [salt, h] = hash.split(':');
  return timingSafeEqual(Buffer.from(h, 'hex'), scryptSync(senha, salt, 32));
}

/**
 * Guarda tudo em arrays na memória (some ao reiniciar o servidor).
 * Já vem com os mesmos dados de exemplo do protótipo HTML.
 */
@Injectable()
export class MemoriaService {
  categorias: Categoria[] = [
    { id: 'burgers', nome: 'Burgers na brasa', ativo: true, ordem: 0 },
    { id: 'combos', nome: 'Combos', ativo: true, ordem: 1 },
    { id: 'acomp', nome: 'Acompanhamentos', ativo: true, ordem: 2 },
    { id: 'bebidas', nome: 'Bebidas', ativo: true, ordem: 3 },
    { id: 'sobremesas', nome: 'Sobremesas', ativo: true, ordem: 4 },
  ];

  produtos: Produto[] = [
    { id: 'p1', nome: 'Dark Clássico', desc: 'Pão brioche, blend bovino 160 g na brasa, queijo prato, alface, tomate e molho da casa.', preco: 29.9, cat: 'burgers', ativo: true, art: 'burger-classico' },
    { id: 'p2', nome: 'Brasa Bacon', desc: 'Blend 160 g, cheddar cremoso, bacon crocante e cebola caramelizada.', preco: 34.9, cat: 'burgers', ativo: true, art: 'burger-bacon' },
    { id: 'p3', nome: 'Smash Duplo', desc: 'Dois smash de 90 g, queijo americano duplo, picles e molho especial.', preco: 32.9, cat: 'burgers', ativo: true, art: 'burger-duplo' },
    { id: 'p4', nome: 'Chama Picante', desc: 'Blend 160 g, queijo pepper jack, jalapeño, alface e maionese de chipotle.', preco: 33.9, cat: 'burgers', ativo: true, art: 'burger-picante' },
    { id: 'p5', nome: 'Mineirinho na Brasa', desc: 'Blend 180 g, queijo canastra derretido, cebola crispy e geleia de pimenta.', preco: 37.9, cat: 'burgers', ativo: true, art: 'burger-canastra' },
    { id: 'p6', nome: 'Veggie na Brasa', desc: 'Burger de grão-de-bico, queijo coalho, tomate confitado e rúcula.', preco: 30.9, cat: 'burgers', ativo: true, art: 'burger-veggie' },
    { id: 'p7', nome: 'Combo Clássico', desc: 'Dark Clássico + batata rústica média + refrigerante lata.', preco: 42.9, cat: 'combos', ativo: true, art: 'combo-classico' },
    { id: 'p8', nome: 'Combo Bacon', desc: 'Brasa Bacon + batata rústica média + refrigerante lata.', preco: 47.9, cat: 'combos', ativo: true, art: 'combo-bacon' },
    { id: 'p9', nome: 'Batata rústica', desc: 'Porção média com páprica defumada e maionese verde.', preco: 14.9, cat: 'acomp', ativo: true, art: 'batata' },
    { id: 'p10', nome: 'Batata cheddar e bacon', desc: 'Porção média coberta com cheddar cremoso e bacon em cubos.', preco: 21.9, cat: 'acomp', ativo: true, art: 'batata-cheddar' },
    { id: 'p11', nome: 'Onion rings', desc: 'Anéis de cebola empanados com molho barbecue.', preco: 16.9, cat: 'acomp', ativo: false, art: 'onion' },
    { id: 'p12', nome: 'Refrigerante lata', desc: 'Lata 350 ml. Pergunte os sabores disponíveis.', preco: 6.5, cat: 'bebidas', ativo: true, art: 'refri' },
    { id: 'p13', nome: 'Suco natural', desc: 'Copo 400 ml de laranja, maracujá ou limão.', preco: 9.9, cat: 'bebidas', ativo: true, art: 'suco' },
    { id: 'p14', nome: 'Milkshake de doce de leite', desc: 'Copo 400 ml com chantilly.', preco: 16.9, cat: 'bebidas', ativo: true, art: 'shake' },
    { id: 'p15', nome: 'Brownie com sorvete', desc: 'Brownie quente com bola de sorvete de creme e calda de chocolate.', preco: 15.9, cat: 'sobremesas', ativo: true, art: 'brownie' },
  ];

  usuarios: Usuario[] = [
    { id: 'u1', nome: 'Ana Souza', email: 'ana.souza@email.com', tel: '(38) 99876-5432', senhaHash: hashSenha('demo1234') },
  ];

  enderecos: Endereco[] = [
    { id: 'a1', usuarioId: 'u1', apelido: 'Casa', rua: 'Rua da Glória, 215', bairro: 'Centro', comp: 'Casa azul, portão de madeira', principal: true },
    { id: 'a2', usuarioId: 'u1', apelido: 'Trabalho', rua: 'Rua Direita, 88', bairro: 'Centro', comp: 'Sala 3', principal: false },
  ];

  pedidos: Pedido[] = [];
  proximoNumero = 149;

  constructor() {
    const H = 60;
    const seed: [number, string, string, string, string, [string, number, string?][], Pedido['pay'], StatusPedido, number, string?][] = [
      [131, 'Ana Souza', 'ana.souza@email.com', 'Centro', 'Rua da Glória, 215', [['p1', 2, 'Um sem tomate'], ['p9', 1], ['p12', 2]], 'pix', 'entregue', 50 * H],
      [132, 'Marcos Vieira', 'marcos@email.com', 'Palha', 'Rua do Bonfim, 40', [['p8', 1]], 'credito', 'entregue', 49 * H],
      [133, 'Beatriz Nunes', 'bia@email.com', 'Rio Grande', 'Av. Silva Xavier, 310', [['p4', 1], ['p14', 1]], 'debito', 'cancelado', 47 * H],
      [134, 'Thiago Martins', 'thiago@email.com', 'Consolação', 'Rua Macau do Meio, 12', [['p3', 2], ['p11', 1]], 'dinheiro', 'entregue', 27 * H, '100'],
      [135, 'Larissa Gomes', 'larissa@email.com', 'Bela Vista', 'Rua das Mercês, 77', [['p6', 1], ['p13', 1]], 'pix', 'entregue', 26 * H],
      [136, 'Gustavo Ramos', 'gustavo@email.com', 'Centro', 'Rua Direita, 150', [['p7', 2]], 'credito', 'entregue', 25.5 * H],
      [137, 'Patrícia Lopes', 'patricia@email.com', 'Palha', 'Rua Quitanda, 9', [['p5', 1], ['p15', 1]], 'pix', 'entregue', 24.5 * H],
      [138, 'Eduardo Melo', 'edu@email.com', 'Jardim Imperial', 'Rua das Flores, 201', [['p2', 1], ['p10', 1]], 'debito', 'cancelado', 24 * H],
      [139, 'Renata Cardoso', 'renata@email.com', 'Centro', 'Rua Campos Carvalho, 45', [['p1', 1], ['p12', 1]], 'pix', 'entregue', 3 * H],
      [140, 'Felipe Araújo', 'felipe@email.com', 'Rio Grande', 'Rua São Francisco, 18', [['p3', 1], ['p13', 1]], 'credito', 'entregue', 2.4 * H],
      [141, 'Sofia Ribeiro', 'sofia@email.com', 'Consolação', 'Rua do Amparo, 66', [['p8', 1], ['p15', 1]], 'pix', 'entregue', 1.6 * H],
      [142, 'Daniel Freitas', 'daniel@email.com', 'Bela Vista', 'Rua Bela Vista, 302', [['p4', 2]], 'dinheiro', 'entregue', 1.1 * H, '80'],
      [143, 'Lucas Pereira', 'lucas@email.com', 'Palha', 'Rua do Rosário, 31', [['p6', 1], ['p13', 1]], 'pix', 'entrega', 34],
      [144, 'Juliana Costa', 'juliana@email.com', 'Centro', 'Rua da Glória, 98', [['p8', 1], ['p15', 1]], 'credito', 'pronto', 24],
      [145, 'Rafael Lima', 'rafael@email.com', 'Rio Grande', 'Av. Sílvio Felício, 210', [['p1', 3, 'Um deles sem tomate']], 'dinheiro', 'preparo', 15, '150'],
      [146, 'Camila Rocha', 'camila@email.com', 'Consolação', 'Rua Direita, 402', [['p2', 1], ['p9', 1]], 'debito', 'preparo', 9],
      [147, 'Pedro Alves', 'pedro@email.com', 'Centro', 'Rua Macau de Baixo, 55', [['p3', 2, 'Smash bem passado'], ['p10', 1]], 'pix', 'confirmado', 5],
      [148, 'Fernanda Dias', 'fernanda@email.com', 'Bela Vista', 'Rua do Contorno, 140', [['p5', 1], ['p12', 1]], 'credito', 'novo', 1],
    ];
    const MIN = 60_000;
    this.pedidos = seed.map(([num, cliente, email, bairro, rua, itens, pay, status, minAtras, troco]) => {
      const created = Date.now() - minAtras * MIN;
      const hist: Pedido['hist'] = { novo: created };
      if (status === 'cancelado') hist.cancelado = created + 6 * MIN;
      else {
        const idx = FLUXO.indexOf(status);
        const passo = Math.min(7, minAtras / Math.max(1, idx));
        for (let i = 1; i <= idx; i++) hist[FLUXO[i]] = created + Math.round(passo * i) * MIN;
      }
      return {
        id: novoId('o'), num, usuarioId: email === 'ana.souza@email.com' ? 'u1' : null, cliente, email, bairro, rua,
        itens: itens.map(([pid, qty, obs]) => {
          const p = this.produtos.find((x) => x.id === pid)!;
          return { pid, nome: p.nome, preco: p.preco, qty, obs: obs ?? '' };
        }),
        pay, troco: troco ?? '', status, created, hist,
      };
    });
  }
}
