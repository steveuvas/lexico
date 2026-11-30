const { randomUUID } = require('node:crypto')
const fsrs = require('ts-fsrs')
const { words, catalog, packNames } = require('./material.json')
const curriculum = require('../public/study/curriculum.js')
const content = require('../public/study/content.js')
const tenses = require('../public/study/tenses.js')
const engine = require('../public/study/engine.js')

const core = engine.create({ content, curriculum, tenses, fsrs, words, catalog, packNames, uuid: randomUUID })
const common = Object.values(catalog).flat()

function context(mine, cards, history = [], tz = 0) {
  const pool = [...words, ...common, ...mine]
  const byId = new Map(pool.map(w => [String(w.id), w]))
  return { cards, history, mine, pool, tz, lookup: id => byId.get(String(id)) }
}

function advance(action, run, mine, cards, now = new Date(), history = [], tz = 0) {
  return core.advance(action, run, context(mine, cards, history, tz), now)
}

module.exports = { advance, classify: engine.classify, profile: core.profile, skills: core.skills, situations: core.situations }
