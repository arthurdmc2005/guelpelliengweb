import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CategoriasService } from './categorias.service.js';
import type { CategoriaDto } from './categorias.service.js';

@Controller('categorias')
export class CategoriasController {
  constructor(private readonly service: CategoriasService) {}

  @Get()
  listar(@Query('ativas') ativas?: string) {
    return this.service.listar(ativas === 'true');
  }

  @Get(':id')
  buscar(@Param('id') id: string) {
    return this.service.buscar(id);
  }

  @Post()
  criar(@Body() dto: CategoriaDto) {
    return this.service.criar(dto);
  }

  @Patch(':id')
  atualizar(@Param('id') id: string, @Body() dto: CategoriaDto) {
    return this.service.atualizar(id, dto);
  }

  @Post(':id/mover')
  mover(@Param('id') id: string, @Body('direcao') direcao: number) {
    return this.service.mover(id, Number(direcao));
  }

  @Delete(':id')
  remover(@Param('id') id: string) {
    return this.service.remover(id);
  }
}
