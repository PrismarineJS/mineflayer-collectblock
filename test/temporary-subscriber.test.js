const assert = require('assert')
const { EventEmitter } = require('events')
const { test } = require('node:test')
const { TemporarySubscriber } = require('../lib/TemporarySubscriber')

test('TemporarySubscriber.cleanup removes listeners once and clears subscriptions', () => {
  const bot = new EventEmitter()
  let calls = 0
  let removals = 0
  const origRemoveListener = bot.removeListener.bind(bot)
  bot.removeListener = (event, listener) => {
    removals++
    return origRemoveListener(event, listener)
  }

  const sub = new TemporarySubscriber(bot)
  const listener = () => { calls++ }
  sub.subscribeTo('physicsTick', listener)

  bot.emit('physicsTick')
  assert.strictEqual(calls, 1)

  sub.cleanup()
  assert.strictEqual(removals, 1)
  assert.strictEqual(bot.listenerCount('physicsTick'), 0)

  // Calling cleanup again must not attempt to remove already-removed listeners.
  sub.cleanup()
  assert.strictEqual(removals, 1)

  // A later external registration with the same callback must not be touched.
  bot.on('physicsTick', listener)
  sub.cleanup()
  assert.strictEqual(bot.listenerCount('physicsTick'), 1)
  assert.strictEqual(removals, 1)
})
