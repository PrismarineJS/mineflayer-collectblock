const assert = require('node:assert/strict')
const { EventEmitter } = require('node:events')
const { test } = require('node:test')
const { Vec3 } = require('vec3')
const { CollectBlock } = require('../lib/CollectBlock')

test('collect skips blocks that cannot be harvested with an empty hand', async () => {
  const bot = new EventEmitter()
  let dug = false
  const pos = new Vec3(2, 64, 2)
  class Block {
    constructor () {
      this.position = pos
      this.type = 1
    }

    canHarvest (heldType) {
      return heldType !== null
    }
  }
  const stoneBlock = new Block()

  bot.entity = { position: new Vec3(0, 64, 0) }
  bot.world = {}
  bot.heldItem = null
  bot.inventory = { emptySlotCount: () => 10, items: () => [] }
  bot.blockAt = () => stoneBlock
  bot.tool = { equipForBlock: async () => {} }
  bot.dig = async () => { dug = true }
  bot.pathfinder = {
    movements: { safeToBreak: () => true },
    setMovements () {},
    goto: async () => {},
    stop () {}
  }

  const collector = Object.create(CollectBlock.prototype)
  collector.bot = bot
  collector.movements = null
  collector.chestLocations = []
  collector.itemFilter = () => true
  const { Targets } = require('../lib/Targets')
  collector.targets = new Targets(bot)

  await collector.collect(stoneBlock)
  assert.equal(dug, false)
})

test('collect cleans up entityGone listener when pathfinder.goto rejects during entity pickup', async () => {
  const bot = new EventEmitter()
  class Entity {
    constructor () {
      this.position = new Vec3(4, 64, 0)
      this.isValid = true
    }
  }
  const drop = new Entity()

  bot.entity = { position: new Vec3(0, 64, 0) }
  bot.inventory = { emptySlotCount: () => 10, items: () => [] }
  bot.tool = {}
  bot.pathfinder = {
    setMovements () {},
    goto: async () => {
      const err = new Error('stopped')
      err.name = 'PathStopped'
      throw err
    },
    stop () {}
  }

  const collector = Object.create(CollectBlock.prototype)
  collector.bot = bot
  collector.movements = null
  collector.chestLocations = []
  collector.itemFilter = () => true
  const { Targets } = require('../lib/Targets')
  collector.targets = new Targets(bot)

  await collector.collect(drop)
  assert.equal(bot.listenerCount('entityGone'), 0)
})
