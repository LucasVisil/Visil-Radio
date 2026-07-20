import path from 'node:path'
import 'dotenv/config'
import Fastify from 'fastify'
import cors from '@fastify/cors'
import multipart from '@fastify/multipart'
import cookie from '@fastify/cookie'
import jwt from '@fastify/jwt'
import fastifyStatic from '@fastify/static'
import { prisma } from './lib/prisma.js'
import { authRoutes } from './routes/auth.js'
import { playlistRoutes } from './routes/playlists.js'
import { announcementRoutes } from './routes/announcements.js'
import { radioRoutes } from './routes/radio.js'
import { UPLOADS_ROOT, ensureUploadDirs } from './lib/upload.js'

await ensureUploadDirs()

const app = Fastify({ logger: true })

// Libera localhost e qualquer IP de rede local (192.168.x.x, 10.x.x.x, 172.16-31.x.x) na
// porta do Vite, além do FRONTEND_URL do .env — assim o acesso de outro computador na
// mesma rede funciona mesmo que o IP mude (DHCP), sem precisar editar o .env toda vez.
const LAN_ORIGIN_PATTERN =
  /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}):5173$/

await app.register(cors, {
  origin: (origin, cb) => {
    if (!origin || origin === process.env.FRONTEND_URL || LAN_ORIGIN_PATTERN.test(origin)) {
      return cb(null, true)
    }
    cb(new Error('Origem não permitida pelo CORS.'), false)
  },
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
})

await app.register(multipart, {
  limits: { fileSize: 50 * 1024 * 1024 },
})

await app.register(fastifyStatic, {
  root: UPLOADS_ROOT,
  prefix: '/uploads/',
})

await app.register(cookie)

await app.register(jwt, {
  secret: process.env.JWT_SECRET as string,
  cookie: {
    cookieName: 'token',
    signed: false,
  },
})

app.decorate('authenticate', async (request, reply) => {
  try {
    await request.jwtVerify()
  } catch {
    reply.code(401).send({ error: 'Não autenticado.' })
  }
})

app.get('/health', async () => {
  return { status: 'ok' }
})

app.get('/health/db', async () => {
  const playlistCount = await prisma.playlist.count()
  return { status: 'ok', playlistCount }
})

await app.register(authRoutes)
await app.register(playlistRoutes)
await app.register(announcementRoutes)
await app.register(radioRoutes)

const port = Number(process.env.PORT ?? 3333)

app
  .listen({ port, host: '0.0.0.0' })
  .catch((err) => {
    app.log.error(err)
    process.exit(1)
  })
