import Fastify, { type FastifyError, type FastifyInstance } from 'fastify';
import { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import { userRoutes } from './routes/users';

// Built separately from server.ts so it can be injected in tests.
export function buildApp(): FastifyInstance {
  const app = Fastify({
    logger: true,
    ajv: { customOptions: { coerceTypes: true, removeAdditional: false } },
  }).withTypeProvider<TypeBoxTypeProvider>();

  app.get('/health', async () => ({ status: 'ok' }));

  app.register(userRoutes);

  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (error.validation) {
      return reply.code(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: error.message,
        details: error.validation,
      });
    }

    request.log.error(error);
    const status = error.statusCode && error.statusCode >= 400 ? error.statusCode : 500;
    return reply.code(status).send({
      statusCode: status,
      error: status === 500 ? 'Internal Server Error' : error.name,
      message: status === 500 ? 'An unexpected error occurred' : error.message,
    });
  });

  app.setNotFoundHandler((request, reply) => {
    reply.code(404).send({
      statusCode: 404,
      error: 'Not Found',
      message: `Route ${request.method} ${request.url} not found`,
    });
  });

  return app;
}
