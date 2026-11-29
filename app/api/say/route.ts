import {createHash} from 'node:crypto'
import {generateSpeech} from 'ai'
import {createClient} from '@/lib/supabase/server'
import {writer} from '@/lib/vuelta-store'

const MODEL = 'elevenlabs/eleven-flash-v2.5'
const BUCKET = 'vuelta-audio'
const MAX_CHARS = 240
const SPANISH_TEXT = /^[\p{Script=Latin}\d\s.,;:¿?¡!'"«»()\-–—…]+$/u

const audio = (body: Uint8Array) =>
  new Response(Buffer.from(body), {
    headers: {'Content-Type': 'audio/mpeg', 'Cache-Control': 'private, max-age=31536000, immutable'},
  })
const refuse = (status: number) => new Response(null, {status, headers: {'Cache-Control': 'no-store'}})

export async function GET(req: Request) {
  const text = new URL(req.url).searchParams.get('t')?.normalize('NFC').replace(/\s+/g, ' ').trim() ?? ''
  if (!text || text.length > MAX_CHARS || !SPANISH_TEXT.test(text)) return refuse(400)

  const db = await createClient()
  const {data: {user}} = await db.auth.getUser()
  if (!user) return refuse(401)

  const storage = writer().storage.from(BUCKET)
  const file = `${MODEL.replace('/', '_')}/${createHash('sha256').update(text).digest('hex')}.mp3`

  const cached = await storage.download(file)
  if (cached.data) return audio(new Uint8Array(await cached.data.arrayBuffer()))

  try {
    const {audio: speech} = await generateSpeech({model: MODEL, text, language: 'es'})
    await storage.upload(file, speech.uint8Array, {contentType: 'audio/mpeg', upsert: true})
    return audio(speech.uint8Array)
  } catch {
    return refuse(502)
  }
}
