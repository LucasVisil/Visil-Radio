import type { FastifyInstance } from 'fastify'
import { prisma } from '../lib/prisma.js'
import { saveMultipartFile, deleteUploadedFile } from '../lib/upload.js'

export async function announcementRoutes(app: FastifyInstance) {
  app.get('/announcements', { preHandler: app.authenticate }, async () => {
    return prisma.announcement.findMany({ orderBy: { createdAt: 'desc' } })
  })

  app.post('/announcements', { preHandler: app.authenticate }, async (request, reply) => {
    const data = await request.file()
    if (!data) return reply.code(400).send({ error: 'Nenhum arquivo enviado.' })
    if (!data.mimetype.startsWith('audio/')) {
      return reply.code(400).send({ error: 'Envie um arquivo de áudio.' })
    }

    const titleField = data.fields.title as { value?: string } | undefined
    const title = titleField?.value?.trim() || data.filename

    const { filename, durationMs } = await saveMultipartFile(data, 'announcements')

    const announcement = await prisma.announcement.create({
      data: { title, filename, durationMs },
    })

    return reply.code(201).send(announcement)
  })

  app.delete<{ Params: { id: string } }>(
    '/announcements/:id',
    { preHandler: app.authenticate },
    async (request, reply) => {
      const id = Number(request.params.id)
      const announcement = await prisma.announcement.findUnique({ where: { id } })
      if (!announcement) return reply.code(404).send({ error: 'Chamada não encontrada.' })

      await prisma.announcement.delete({ where: { id } })
      await deleteUploadedFile('announcements', announcement.filename)

      return { ok: true }
    },
  )
}
