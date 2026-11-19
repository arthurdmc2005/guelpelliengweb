import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { UsuariosService } from './usuarios.service.js';
import type { UsuarioDto } from './usuarios.service.js';
import { EnderecosService } from './enderecos.service.js';
import type { EnderecoDto } from './enderecos.service.js';
import { BAIRROS } from '../common/entidades.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly usuarios: UsuariosService) {}

  @Post('login')
  login(@Body() body: { email: string; senha: string }) {
    return this.usuarios.login(body.email, body.senha);
  }

  @Post('cadastro')
  cadastro(@Body() dto: UsuarioDto) {
    return this.usuarios.criar(dto);
  }

  @Get('bairros')
  bairros() {
    return BAIRROS;
  }
}

@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuarios: UsuariosService, private readonly enderecos: EnderecosService) {}

  @Get()
  listar() {
    return this.usuarios.listar();
  }

  @Get(':id')
  buscar(@Param('id') id: string) {
    return this.usuarios.buscar(id);
  }

  @Post()
  criar(@Body() dto: UsuarioDto) {
    return this.usuarios.criar(dto);
  }

  @Patch(':id')
  atualizar(@Param('id') id: string, @Body() dto: UsuarioDto) {
    return this.usuarios.atualizar(id, dto);
  }

  @Delete(':id')
  remover(@Param('id') id: string) {
    return this.usuarios.remover(id);
  }

  // ----- endereços do usuário -----

  @Get(':uid/enderecos')
  listarEnderecos(@Param('uid') uid: string) {
    return this.enderecos.listar(uid);
  }

  @Get(':uid/enderecos/:id')
  buscarEndereco(@Param('uid') uid: string, @Param('id') id: string) {
    return this.enderecos.buscar(uid, id);
  }

  @Post(':uid/enderecos')
  criarEndereco(@Param('uid') uid: string, @Body() dto: EnderecoDto) {
    return this.enderecos.criar(uid, dto);
  }

  @Patch(':uid/enderecos/:id')
  atualizarEndereco(@Param('uid') uid: string, @Param('id') id: string, @Body() dto: EnderecoDto) {
    return this.enderecos.atualizar(uid, id, dto);
  }

  @Delete(':uid/enderecos/:id')
  removerEndereco(@Param('uid') uid: string, @Param('id') id: string) {
    return this.enderecos.remover(uid, id);
  }
}
