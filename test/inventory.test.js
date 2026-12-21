const assert = require('node:assert/strict')
const { test } = require('node:test')
const { Vec3 } = require('vec3')
const { emptyInventory, emptyInventoryIfFull } = require('../lib/Inventory')

function makeMockBot ({ items, chestsByPos, emptySlots = 0 }) {
  return {
    entity: { position: new Vec3(0, 64, 0) },
    pathfinder: { async goto () {} },
    inventory: {
      emptySlotCount: () => emptySlots,
      items: () => items
    },
    blockAt: (pos) => ({ position: pos }),
    openChest: async (block) => chestsByPos.get(`${block.position.x},${block.position.y},${block.position.z}`)
  }
}

test('emptyInventory closes each opened chest on overflow and normal completion', async () => {
  const closed = []
  const deposited = []
  const fullChest = {
    firstEmptyContainerSlot: () => null,
    deposit: async () => {},
    close: () => closed.push('full')
  }
  const openChest = {
    firstEmptyContainerSlot: () => 0,
    deposit: async (type, meta, count) => deposited.push({ type, meta, count }),
    close: () => closed.push('second')
  }
  const chests = new Map([
    ['1,64,0', fullChest],
    ['3,64,0', openChest]
  ])
  const items = [
    { name: 'iron_pickaxe', type: 257, metadata: 0, count: 1 },
    { name: 'cobblestone', type: 4, metadata: 0, count: 64 }
  ]
  const bot = makeMockBot({ items, chestsByPos: chests })

  await emptyInventory(bot, [new Vec3(1, 64, 0), new Vec3(3, 64, 0)], (item) => item.name !== 'iron_pickaxe')
  assert.deepEqual(closed, ['full', 'second'])
  assert.deepEqual(deposited, [{ type: 4, meta: 0, count: 64 }])
})

test('emptyInventory closes chest even when deposit throws', async () => {
  let closed = false
  const badChest = {
    firstEmptyContainerSlot: () => 0,
    deposit: async () => { throw new Error('deposit failed') },
    close: () => { closed = true }
  }
  const chests = new Map([['1,64,0', badChest]])
  const bot = makeMockBot({
    items: [{ name: 'dirt', type: 3, metadata: 0, count: 16 }],
    chestsByPos: chests
  })

  await assert.rejects(() => emptyInventory(bot, [new Vec3(1, 64, 0)], () => true), /deposit failed/)
  assert.equal(closed, true)
})

test('emptyInventoryIfFull callback forwards itemFilter and invokes callback', async () => {
  let closed = false
  const deposited = []
  const chest = {
    firstEmptyContainerSlot: () => 0,
    deposit: async (type, meta, count) => deposited.push({ type, count }),
    close: () => { closed = true }
  }
  const bot = makeMockBot({
    emptySlots: 0,
    items: [
      { name: 'diamond_pickaxe', type: 278, metadata: 0, count: 1 },
      { name: 'stone', type: 1, metadata: 0, count: 32 }
    ],
    chestsByPos: new Map([['2,64,0', chest]])
  })

  await new Promise((resolve, reject) => {
    emptyInventoryIfFull(bot, [new Vec3(2, 64, 0)], (item) => item.name === 'stone', (err) => {
      if (err) reject(err)
      else resolve()
    })
  })
  assert.equal(closed, true)
  assert.deepEqual(deposited, [{ type: 1, count: 32 }])
})
