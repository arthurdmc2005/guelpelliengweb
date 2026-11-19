import { Module } from '@nestjs/common';
import { AuthController, UsuariosController } from './usuarios.controller.js';
import { UsuariosService } from './usuarios.service.js';
import { EnderecosService } from './enderecos.service.js';

@Module({ controllers: [AuthController, UsuariosController], providers: [UsuariosService, EnderecosService] })
export class UsuariosModule {}
