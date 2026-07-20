import { createWriteStream } from 'node:fs'
import { unlink, mkdir } from 'node:fs/promises'
import { pipeline } from 'node:stream/promises'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import type { MultipartFile } from '@fastify/multipart'
import { parseFile } from 'music-metadata'

export const UPLOADS_ROOT = path.join(process.cwd(), 'uploads')

// Usado quando não conseguimos ler a duração real do áudio (arquivo corrompido,
// formato não suportado etc.) pra não quebrar o cálculo de sincronização da rádio.
export const FALLBACK_DURATION_MS = 3 * 60 * 1000

// Um Volume montado em /uploads (Railway, etc.) substitui o conteúdo daquela pasta
// por um volume vazio — as subpastas tracks/announcements que existiam na imagem
// (via .gitkeep) somem. Garante que elas existam antes de gravar qualquer arquivo.
export async function ensureUploadDirs() {
  await mkdir(path.join(UPLOADS_ROOT, 'tracks'), { recursive: true })
  await mkdir(path.join(UPLOADS_ROOT, 'announcements'), { recursive: true })
}

export async function saveMultipartFile(file: MultipartFile, subdir: 'tracks' | 'announcements') {
  const ext = path.extname(file.filename) || '.mp3'
  const storedName = `${randomUUID()}${ext}`
  const destPath = path.join(UPLOADS_ROOT, subdir, storedName)
  await mkdir(path.dirname(destPath), { recursive: true })
  await pipeline(file.file, createWriteStream(destPath))

  let durationMs = FALLBACK_DURATION_MS
  try {
    const metadata = await parseFile(destPath)
    if (metadata.format.duration) {
      durationMs = Math.round(metadata.format.duration * 1000)
    }
  } catch {
    // mantém o fallback
  }

  return { filename: storedName, durationMs }
}

export async function deleteUploadedFile(subdir: 'tracks' | 'announcements', filename: string) {
  await unlink(path.join(UPLOADS_ROOT, subdir, filename)).catch(() => {})
}
