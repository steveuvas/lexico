import {z} from 'zod'
import {createClient} from '@/lib/supabase/server'
import {loadStudy,loadHistory,readSpace,unwrap,writer} from '@/lib/vuelta-store'
import {json,fail,readBody} from '@/lib/vuelta-http'
import {advance,profile} from '@/lib/learning.cjs'

const word=z.object({es:z.string().trim().min(1).max(250),ru:z.string().trim().min(1).max(500),meta:z.object({cat:z.string().max(30),status:z.string().max(80),raw:z.string().max(500).optional(),meaning:z.string().max(1000).optional(),example:z.string().max(2000).optional(),forms:z.string().max(2000).optional()})})
const uuid=z.uuid(),key=z.string().max(100),tz=z.int().min(-840).max(840).catch(0)
const op=z.discriminatedUnion('op',[
  z.object({op:z.literal('start'),mode:z.enum(['topic','skill','word','deck','daily','retry','errors','situation']),key:key.optional(),format:z.enum(['all','mixed','phrase','write','flash','pair','choice','mix','listen']).optional(),minutes:z.int().min(2).max(20).optional()}),
  z.object({op:z.literal('next')}),
  z.object({op:z.literal('hint')}),
  z.object({op:z.literal('flip')}),
  z.object({op:z.literal('pair'),left:key,right:key}),
  z.object({op:z.literal('answer'),values:z.array(z.string().max(1000)).max(6),skip:z.boolean().optional(),reveal:z.boolean().optional(),ms:z.int().min(0).max(600000).optional()}),
])

function publicProfile(history:unknown[],offset:number){const p=profile(history,new Date(),offset);const {recent:_recent,...rest}=p;return rest}

export async function GET(req:Request){try{
  const db=await createClient();const {data:{user},error}=await db.auth.getUser()
  if(!user){if(error&&error.name!=='AuthSessionMissingError'&&error.status!==401)return json({error:'Не удалось проверить сессию. Повторите запрос.'},503);return json({user:null})}
  const offset=tz.parse(Number(new URL(req.url).searchParams.get('tz')))
  const {w,spaces}=await readSpace(db,user)
  const [{entries,run,version,cards},history]=await Promise.all([loadStudy(db,user,w),loadHistory(db,user,w)])
  return json({user:{name:user.email?.split('@')[0]||'Ученик'},w,spaces,entries,version,run,due:cards.filter(x=>Date.parse(x.card.due)<=Date.now()).length,profile:publicProfile(history,offset)})
}catch(e){return fail(e)}}

export async function POST(req:Request){try{
  const body=await readBody(req);const db=await createClient();const {data:{user}}=await db.auth.getUser()
  if(!user)return json({error:'Для сохранения войдите в аккаунт.'},401)
  if(body.op==='logout'){const {error}=await db.auth.signOut({scope:'local'});if(error)throw Error();return json({ok:true})}
  const {w,spaces}=await readSpace(db,user)
  if(body.space!==w)return json({error:'Открыт другой словарь. Обновите страницу.'},409)
  if(body.op==='invite'){if(!spaces.some(s=>s.id===w&&s.owner))return json({error:'Ссылку создаёт владелец словаря.'},403);return json({token:unwrap(await db.rpc('vuelta_make_invite',{w}))})}
  if(body.op==='switch'){unwrap(await db.rpc('vuelta_switch_space',{w:uuid.parse(body.to)}));return json({ok:true})}
  if(body.op==='import'){const items=z.array(word).min(1).max(1500).parse(body.items);return json({added:unwrap(await db.rpc('vuelta_import',{w,items}))})}
  if(body.op==='edit'){const edit=word.pick({es:true,ru:true}).extend({id:uuid,version:z.int().positive()}).parse(body);const result=await db.rpc('vuelta_edit',{w,entry:edit.id,revision:edit.version,spanish:edit.es,russian:edit.ru});if(result.error?.message==='conflict'||result.error?.code==='23505')return json({error:'Слово уже изменено или такая пара есть в словаре. Обновите список.'},409);unwrap(result);return json({ok:true})}
  const action=op.parse(body),cmd=uuid.parse(body.cmd),rev=z.int().nonnegative().parse(body.version),offset=tz.parse(body.tz)
  const [{entries,cards,version,run},history]=await Promise.all([loadStudy(db,user,w),action.op==='start'?loadHistory(db,user,w):Promise.resolve([])])
  const admin=writer()
  if(rev!==version){const prior=unwrap(await admin.from('vuelta_commands').select('command_id').eq('space_id',w).eq('user_id',user.id).eq('command_id',cmd).maybeSingle());return prior?json({version,run}):json({error:'Занятие изменилось на другом устройстве. Загрузите актуальное состояние.'},409)}
  let tx
  try{tx=advance(action,run,entries,cards,new Date(),history,offset)}catch(e){const m=e instanceof Error?e.message:'';if(['EMPTY','INVALID','STALE'].includes(m))return json({error:m==='EMPTY'?'Для этой темы пока нет заданий. Выберите другую.':'Ответ не принят. Проверьте задание.'},400);throw e}
  const status=unwrap(await admin.rpc('vuelta_commit',{w,u:user.id,rev,cmd,snapshot:tx.run,attempts:tx.events,cards:tx.cards}))
  if(status==='conflict')return json({error:'Занятие изменилось. Загрузите актуальное состояние.'},409)
  if(status==='duplicate'){const r=unwrap(await db.from('vuelta_progress').select('version,run').eq('space_id',w).eq('user_id',user.id).single());return json(r)}
  return json({version:version+1,run:tx.run})
}catch(e){return fail(e)}}
