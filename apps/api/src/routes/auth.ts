import type { FastifyInstance } from 'fastify'
import bcrypt from 'bcryptjs'
import { prisma } from '../lib/prisma.js'

const COOKIE_NAME = 'token'

export async function authRoutes(app: FastifyInstance) {
  app.post<{ Body: { username: string; password: string } }>('/auth/login', async (request, reply) => {
    const { username, password } = request.body

    const admin = await prisma.admin.findUnique({ where: { username } })
    if (!admin) {
      return reply.code(401).send({ error: 'Usuário ou senha inválidos.' })
    }

    const passwordMatches = await bcrypt.compare(password, admin.passwordHash)
    if (!passwordMatches) {
      return reply.code(401).send({ error: 'Usuário ou senha inválidos.' })
    }

    const token = app.jwt.sign({ sub: admin.id, username: admin.username })

    reply.setCookie(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 dias
    })

    return { username: admin.username }
  })

  app.post('/auth/logout', async (_request, reply) => {
    reply.clearCookie(COOKIE_NAME, { path: '/' })
    return { ok: true }
  })

  app.get('/auth/me', { preHandler: app.authenticate }, async (request) => {
    return { username: request.user.username }
  })
}
