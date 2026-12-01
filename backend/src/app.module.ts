import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module.js';
import { HealthModule } from './health/health.module.js';
import { CategoriasModule } from './categorias/categorias.module.js';
import { ProdutosModule } from './produtos/produtos.module.js';
import { PedidosModule } from './pedidos/pedidos.module.js';
import { UsuariosModule } from './usuarios/usuarios.module.js';

@Module({
  imports: [DatabaseModule, HealthModule, CategoriasModule, ProdutosModule, UsuariosModule, PedidosModule],
})
export class AppModule {}
