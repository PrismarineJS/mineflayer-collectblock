const assert = require('node:assert/strict')
const { test } = require('node:test')
const { Vec3 } = require('vec3')
const { findFromVein } = require('../lib/BlockVeins')

function createFakeBot (coords, type = 16) {
  const map = new Map(coords.map(([x, y, z]) => [`${x},${y},${z}`, new Vec3(x, y, z)]))
  return {
    // prismarine-world allocates a fresh Block instance on each blockAt() call
    blockAt (pos) {
      const p = map.get(`${pos.x},${pos.y},${pos.z}`)
      if (!p) return { type: 1, position: new Vec3(pos.x, pos.y, pos.z) }
      return { type, position: new Vec3(p.x, p.y, p.z) }
    }
  }
}

test('findFromVein returns each block position once even when blockAt returns fresh instances', () => {
  const singleBot = createFakeBot([[10, 64, 10]])
  const singleStart = singleBot.blockAt(new Vec3(10, 64, 10))
  const single = findFromVein(singleBot, singleStart, 100, 16, 1)
  assert.equal(single.length, 1)
  assert.deepEqual([single[0].position.x, single[0].position.y, single[0].position.z], [10, 64, 10])

  const veinCoords = [[0, 50, 0], [1, 50, 0], [1, 51, 0], [1, 51, 1]]
  const veinBot = createFakeBot(veinCoords)
  const start = veinBot.blockAt(new Vec3(0, 50, 0))
  const vein = findFromVein(veinBot, start, 100, 16, 1)
  assert.equal(vein.length, 4)
  const uniqueKeys = new Set(vein.map(b => `${b.position.x},${b.position.y},${b.position.z}`))
  assert.equal(uniqueKeys.size, 4)
})

test('findFromVein honors maxBlocks and maxDistance limits', () => {
  const lineCoords = [[0, 40, 0], [1, 40, 0], [2, 40, 0], [3, 40, 0]]
  const bot = createFakeBot(lineCoords)
  const start = bot.blockAt(new Vec3(0, 40, 0))

  assert.equal(findFromVein(bot, start, 2, 16, 1).length, 2)
  assert.equal(findFromVein(bot, start, 100, 2, 1).length, 3)
})
