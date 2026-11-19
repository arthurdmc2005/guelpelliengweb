import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./cliente/cliente-layout').then((m) => m.ClienteLayout),
    children: [
      { path: '', title: 'DarkGrill · Cardápio', loadComponent: () => import('./cliente/cardapio').then((m) => m.Cardapio) },
      { path: 'carrinho', title: 'DarkGrill · Carrinho', loadComponent: () => import('./cliente/carrinho').then((m) => m.Carrinho) },
      { path: 'checkout', title: 'DarkGrill · Finalizar pedido', loadComponent: () => import('./cliente/checkout').then((m) => m.Checkout) },
      { path: 'login', title: 'DarkGrill · Entrar', loadComponent: () => import('./cliente/login').then((m) => m.Login) },
      { path: 'pedidos', title: 'DarkGrill · Meus pedidos', loadComponent: () => import('./cliente/pedido').then((m) => m.PedidoPage) },
      { path: 'pedidos/:id', title: 'DarkGrill · Pedido', loadComponent: () => import('./cliente/pedido').then((m) => m.PedidoPage) },
      { path: 'conta', title: 'DarkGrill · Minha conta', loadComponent: () => import('./cliente/conta').then((m) => m.Conta) },
    ],
  },
  {
    path: 'gestao',
    loadComponent: () => import('./gestao/gestao-layout').then((m) => m.GestaoLayout),
    children: [
      { path: '', title: 'Gestão · Pedidos', loadComponent: () => import('./gestao/kanban').then((m) => m.Kanban) },
      { path: 'produtos', title: 'Gestão · Produtos', loadComponent: () => import('./gestao/produtos').then((m) => m.Produtos) },
      { path: 'categorias', title: 'Gestão · Categorias', loadComponent: () => import('./gestao/categorias').then((m) => m.Categorias) },
      { path: 'historico', title: 'Gestão · Histórico', loadComponent: () => import('./gestao/historico').then((m) => m.Historico) },
    ],
  },
  { path: 'cozinha', title: 'DarkGrill · Cozinha', loadComponent: () => import('./cozinha/cozinha').then((m) => m.Cozinha) },
  { path: '**', redirectTo: '' },
];
