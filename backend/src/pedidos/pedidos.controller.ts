import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { PedidosService } from './pedidos.service.js';
import type { AtualizarPedidoDto, CriarPedidoDto, FiltroPedidos } from './pedidos.service.js';

@Controller('pedidos')
export class PedidosController {
  constructor(private readonly service: PedidosService) {}

  @Get()
  listar(@Query() filtro: FiltroPedidos) {
    return this.service.listar(filtro);
  }

  /** Precisa vir antes de ':id', senão "historico" seria lido como id de pedido. */
  @Get('historico')
  historico(@Query('periodo') periodo?: string) {
    return this.service.historico(periodo);
  }

  @Get(':id')
  buscar(@Param('id') id: string) {
    return this.service.buscar(id);
  }

  @Post()
  criar(@Body() dto: CriarPedidoDto) {
    return this.service.criar(dto);
  }

  @Patch(':id')
  atualizar(@Param('id') id: string, @Body() dto: AtualizarPedidoDto) {
    return this.service.atualizar(id, dto);
  }

  @Post(':id/avancar')
  avancar(@Param('id') id: string) {
    return this.service.avancar(id);
  }

  @Delete(':id')
  remover(@Param('id') id: string) {
    return this.service.remover(id);
  }
}
