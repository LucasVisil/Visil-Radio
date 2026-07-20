import type { FastifyInstance } from 'fastify'
import { prisma } from '../lib/prisma.js'
import { FALLBACK_DURATION_MS } from '../lib/upload.js'

const ANNOUNCEMENT_INTERVAL = 3

type QueueItem = {
  type: 'track' | 'announcement'
  id: number
  title: string
  url: string
  durationMs: number
}

async function buildQueue(playlistId: number) {
  const playlist = await prisma.playlist.findUnique({
    where: { id: playlistId },
    include: { tracks: { orderBy: { position: 'asc' } } },
  })

  if (!playlist || !playlist.isActive) return null

  // Playlists que já estavam "no ar" antes do relógio de transmissão existir
  // (dado legado) não têm startedAt — inicia agora em vez de quebrar o cálculo.
  if (!playlist.startedAt) {
    playlist.startedAt = new Date()
    await prisma.playlist.update({ where: { id: playlist.id }, data: { startedAt: playlist.startedAt } })
  }

  const announcements = await prisma.announcement.findMany({ orderBy: { createdAt: 'asc' } })

  const items: QueueItem[] = []
  let announcementIndex = 0

  playlist.tracks.forEach((track, index) => {
    items.push({
      type: 'track',
      id: track.id,
      title: track.title,
      url: `/uploads/tracks/${track.filename}`,
      durationMs: track.durationMs ?? FALLBACK_DURATION_MS,
    })

    const isIntervalReached = (index + 1) % ANNOUNCEMENT_INTERVAL === 0
    if (isIntervalReached && announcements.length > 0) {
      const announcement = announcements[announcementIndex % announcements.length]
      items.push({
        type: 'announcement',
        id: announcement.id,
        title: announcement.title,
        url: `/uploads/announcements/${announcement.filename}`,
        durationMs: announcement.durationMs ?? FALLBACK_DURATION_MS,
      })
      announcementIndex += 1
    }
  })

  return { playlist, items }
}

export async function radioRoutes(app: FastifyInstance) {
  // Rotas públicas: qualquer um pode ouvir, sem login.

  // Lista todas as playlists (não só as no ar) pra alimentar o formulário de sugestão
  // de música — só nome e id, nada sensível.
  app.get('/radio/playlists', async () => {
    return prisma.playlist.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    })
  })

  app.get('/radio/stations', async () => {
    const playlists = await prisma.playlist.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      include: { _count: { select: { tracks: true } } },
    })

    return playlists.map((playlist) => ({
      id: playlist.id,
      name: playlist.name,
      trackCount: playlist._count.tracks,
    }))
  })

  app.get<{ Params: { id: string } }>('/radio/queue/:id', async (request, reply) => {
    const playlistId = Number(request.params.id)
    const result = await buildQueue(playlistId)

    if (!result) {
      return reply.code(404).send({ error: 'Estação não encontrada ou fora do ar.' })
    }

    const { playlist, items } = result

    if (items.length === 0 || !playlist.startedAt) {
      return { playlistName: playlist.name, items: [], startIndex: 0, startOffsetMs: 0 }
    }

    const totalDurationMs = items.reduce((sum, item) => sum + item.durationMs, 0)
    const elapsedMs = Date.now() - playlist.startedAt.getTime()
    const cyclePosMs = ((elapsedMs % totalDurationMs) + totalDurationMs) % totalDurationMs

    let cumulativeMs = 0
    let startIndex = 0
    let startOffsetMs = 0

    for (let i = 0; i < items.length; i++) {
      const itemDuration = items[i].durationMs
      if (cyclePosMs < cumulativeMs + itemDuration) {
        startIndex = i
        startOffsetMs = cyclePosMs - cumulativeMs
        break
      }
      cumulativeMs += itemDuration
    }

    return { playlistName: playlist.name, items, startIndex, startOffsetMs }
  })
}
