import type { FastifyInstance } from 'fastify'
import { prisma } from '../lib/prisma.js'
import { saveMultipartFile, deleteUploadedFile } from '../lib/upload.js'

export async function playlistRoutes(app: FastifyInstance) {
  app.get('/playlists', { preHandler: app.authenticate }, async () => {
    return prisma.playlist.findMany({
      orderBy: { createdAt: 'asc' },
      include: { _count: { select: { tracks: true } } },
    })
  })

  app.get<{ Params: { id: string } }>('/playlists/:id', { preHandler: app.authenticate }, async (request, reply) => {
    const id = Number(request.params.id)
    const playlist = await prisma.playlist.findUnique({
      where: { id },
      include: { tracks: { orderBy: { position: 'asc' } } },
    })
    if (!playlist) return reply.code(404).send({ error: 'Playlist não encontrada.' })
    return playlist
  })

  app.post<{ Body: { name: string } }>('/playlists', { preHandler: app.authenticate }, async (request, reply) => {
    const { name } = request.body
    if (!name?.trim()) return reply.code(400).send({ error: 'Nome é obrigatório.' })
    const playlist = await prisma.playlist.create({ data: { name: name.trim() } })
    return reply.code(201).send(playlist)
  })

  app.patch<{ Params: { id: string }; Body: { name?: string; isActive?: boolean } }>(
    '/playlists/:id',
    { preHandler: app.authenticate },
    async (request, reply) => {
      const id = Number(request.params.id)
      const { name, isActive } = request.body

      const playlist = await prisma.playlist.findUnique({ where: { id } })
      if (!playlist) return reply.code(404).send({ error: 'Playlist não encontrada.' })

      // Várias playlists podem estar "no ar" ao mesmo tempo (o ouvinte escolhe qual
      // estação quer ouvir). Ligar uma que estava desligada reinicia o relógio dela
      // do zero; se já estava ligada, não mexe no relógio (evita reiniciar à toa).
      const isTurningOn = isActive === true && !playlist.isActive

      const updated = await prisma.playlist.update({
        where: { id },
        data: {
          ...(name !== undefined ? { name: name.trim() } : {}),
          ...(isActive !== undefined ? { isActive } : {}),
          ...(isTurningOn ? { startedAt: new Date() } : {}),
        },
      })
      return updated
    },
  )

  app.delete<{ Params: { id: string } }>('/playlists/:id', { preHandler: app.authenticate }, async (request, reply) => {
    const id = Number(request.params.id)
    const playlist = await prisma.playlist.findUnique({ where: { id }, include: { tracks: true } })
    if (!playlist) return reply.code(404).send({ error: 'Playlist não encontrada.' })

    await prisma.playlist.delete({ where: { id } })
    await Promise.all(playlist.tracks.map((track) => deleteUploadedFile('tracks', track.filename)))

    return { ok: true }
  })

  app.post<{ Params: { id: string } }>(
    '/playlists/:id/tracks',
    { preHandler: app.authenticate },
    async (request, reply) => {
      const playlistId = Number(request.params.id)
      const playlist = await prisma.playlist.findUnique({ where: { id: playlistId } })
      if (!playlist) return reply.code(404).send({ error: 'Playlist não encontrada.' })

      const data = await request.file()
      if (!data) return reply.code(400).send({ error: 'Nenhum arquivo enviado.' })
      if (!data.mimetype.startsWith('audio/')) {
        return reply.code(400).send({ error: 'Envie um arquivo de áudio.' })
      }

      const titleField = data.fields.title as { value?: string } | undefined
      const title = titleField?.value?.trim() || data.filename

      const { filename, durationMs } = await saveMultipartFile(data, 'tracks')

      const lastTrack = await prisma.track.findFirst({
        where: { playlistId },
        orderBy: { position: 'desc' },
      })

      const track = await prisma.track.create({
        data: {
          title,
          filename,
          durationMs,
          position: (lastTrack?.position ?? -1) + 1,
          playlistId,
        },
      })

      return reply.code(201).send(track)
    },
  )

  app.patch<{ Params: { id: string }; Body: { trackIds: number[] } }>(
    '/playlists/:id/tracks/reorder',
    { preHandler: app.authenticate },
    async (request, reply) => {
      const playlistId = Number(request.params.id)
      const { trackIds } = request.body

      const tracks = await prisma.track.findMany({ where: { playlistId } })
      const validIds = new Set(tracks.map((t) => t.id))
      const allBelongToPlaylist = trackIds.every((id) => validIds.has(id))
      if (!allBelongToPlaylist || trackIds.length !== tracks.length) {
        return reply.code(400).send({ error: 'Lista de faixas inválida para esta playlist.' })
      }

      await prisma.$transaction(
        trackIds.map((trackId, index) =>
          prisma.track.update({
            where: { id: trackId },
            data: { position: index },
          }),
        ),
      )

      return { ok: true }
    },
  )

  app.delete<{ Params: { trackId: string } }>(
    '/tracks/:trackId',
    { preHandler: app.authenticate },
    async (request, reply) => {
      const trackId = Number(request.params.trackId)
      const track = await prisma.track.findUnique({ where: { id: trackId } })
      if (!track) return reply.code(404).send({ error: 'Faixa não encontrada.' })

      await prisma.track.delete({ where: { id: trackId } })
      await deleteUploadedFile('tracks', track.filename)

      return { ok: true }
    },
  )
}
