import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import { Type } from '@sinclair/typebox';
import { userRepository } from '../repositories/userRepository';
import { topMatches } from '../matching/matcher';
import {
  CreateUserBody,
  ListUsersQuery,
  UserIdParams,
  UserSchema,
  MatchSchema,
  ErrorSchema,
} from './schemas';

export const userRoutes: FastifyPluginAsyncTypebox = async (app) => {
  app.post(
    '/users',
    { schema: { body: CreateUserBody, response: { 201: UserSchema } } },
    async (request, reply) => {
      const user = await userRepository.create(request.body);
      return reply.code(201).send(user);
    },
  );

  app.get(
    '/users',
    {
      schema: {
        querystring: ListUsersQuery,
        response: { 200: Type.Array(UserSchema) },
      },
    },
    async (request) => {
      const { limit, offset } = request.query;
      return userRepository.findAll(limit, offset);
    },
  );

  app.get(
    '/users/:id/match',
    {
      schema: {
        params: UserIdParams,
        response: { 200: Type.Array(MatchSchema), 404: ErrorSchema },
      },
    },
    async (request, reply) => {
      const { id } = request.params;

      const target = await userRepository.findById(id);
      if (!target) {
        return reply.code(404).send({
          statusCode: 404,
          error: 'Not Found',
          message: `User ${id} not found`,
        });
      }

      const candidates = await userRepository.findMatchCandidates(id);
      return topMatches(target, candidates, 3);
    },
  );
};
