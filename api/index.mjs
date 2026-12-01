// Função da Vercel: todas as rotas /api/* caem aqui (ver vercel.json) e vão para o NestJS.
// O backend é compilado para backend/dist pelo buildCommand antes desta função ser empacotada.
export { default } from '../backend/dist/serverless.js';
