import type { FastifyInstance } from 'fastify'
import bcrypt from 'bcryptjs'
import { prisma } from '../lib/prisma.js'

const COOKIE_NAME = 'token'

// Em produção, frontend (Netlify) e backend (Railway) são domínios diferentes de
// verdade — isso é "cross-site" para o navegador, e cookies com SameSite=Lax são
// silenciosamente descartados nesse caso. Precisa de SameSite=None (que exige Secure).
// Em dev local/rede local, front e back só diferem na porta (mesmo host = "same-site"),
// onde Lax funciona e None seria desnecessário (e quebraria em HTTP puro, sem HTTPS).
const isProduction = process.env.NODE_ENV === 'production'
const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: (isProduction ? 'none' : 'lax') as 'none' | 'lax',
  path: '/',
}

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
      ...cookieOptions,
      maxAge: 60 * 60 * 24 * 7, // 7 dias
    })

    return { username: admin.username }
  })

  app.post('/auth/logout', async (_request, reply) => {
    reply.clearCookie(COOKIE_NAME, cookieOptions)
    return { ok: true }
  })

  app.get('/auth/me', { preHandler: app.authenticate }, async (request) => {
    return { username: request.user.username }
  })
}
