const test = require('node:test')
const assert = require('node:assert/strict')
const { FRIENDS, START, TASKS, canDo, energyFor, findPath, finishTask, freshDay, inviteFriend, momentsLeft, moveWithCollision, nearbyInteraction, parseSave, walkable } = require('../.next/game-tests/model.js')

const inviteEveryone = day => FRIENDS.reduce((current, friend) => inviteFriend(current, friend.id), day)

test('work and gym both require a social break, in either order', () => {
  for (const first of ['work', 'gym']) {
    const second = first === 'work' ? 'gym' : 'work'
    let day = finishTask(freshDay(), first)
    assert.equal(day.completed.length, 1)
    assert.equal(canDo(day, second), false)
    assert.equal(finishTask(day, second), day, 'a blocked activity must not charge time or energy')
    day = finishTask(inviteEveryone(day), 'friends', 'Hawker dinner')
    assert.equal(canDo(day, second), true)
    day = finishTask(day, second)
    assert.equal(day.completed.length, 3)
    assert.equal(momentsLeft(day), 0)
    assert.ok(energyFor(day.completed) >= 0)
    assert.deepEqual(parseSave(JSON.stringify(day)), day)
  }
})

test('meeting friends first also allows a complete day, and caps energy', () => {
  let day = finishTask(inviteEveryone(freshDay()), 'friends', 'Park walk')
  assert.equal(energyFor(day.completed), 6)
  day = finishTask(finishTask(day, 'gym'), 'work')
  assert.equal(day.completed.length, 3)
  assert.equal(momentsLeft(day), 0)
  assert.equal(finishTask(day, 'work'), day, 'activities cannot be farmed for rewards')
})

test('friends need three distinct valid invitations and a plan', () => {
  let day = freshDay()
  assert.equal(inviteFriend(day, 'unknown-person'), day)
  day = inviteFriend(day, FRIENDS[0].id)
  assert.equal(inviteFriend(day, FRIENDS[0].id), day)
  assert.equal(finishTask(day, 'friends', 'Board games'), day)
  day = inviteEveryone(day)
  assert.equal(finishTask(day, 'friends'), day)
  assert.equal(finishTask(day, 'friends', 'Not a plan'), day)
  const finished = finishTask(day, 'friends', 'Board games')
  assert.equal(finished.plan, 'Board games')
  assert.equal(finished.completed.length, 1)
})

test('corrupt or impossible saved progress is ignored', () => {
  for (const raw of [null, '', '{', 'null', '42', '{}', JSON.stringify({ ...freshDay(), version: 2 }), JSON.stringify({ ...freshDay(), completed: ['work', 'work'] }), JSON.stringify({ ...freshDay(), completed: ['gym', 'work'] }), JSON.stringify({ ...freshDay(), completed: ['friends'], plan: 'Hawker dinner' }), JSON.stringify({ ...freshDay(), invited: ['alex', 'alex'] }), JSON.stringify({ ...freshDay(), invited: ['stranger'] }), JSON.stringify({ ...freshDay(), plan: 'Not a plan' })]) assert.equal(parseSave(raw), null, String(raw))
  assert.deepEqual(parseSave(JSON.stringify(freshDay())), freshDay())
})

test('every task and friend can be reached from every other destination', () => {
  const destinations = [START, ...TASKS.map(task => task.point), ...FRIENDS.map(friend => friend.point)]
  for (const start of destinations) for (const end of destinations) {
    const route = findPath(start, end)
    assert.ok(route.length, `no route from ${JSON.stringify(start)} to ${JSON.stringify(end)}`)
    assert.ok(Math.hypot(route.at(-1).x - end.x, route.at(-1).z - end.z) < .4)
    for (let i = 0; i < route.length; i++) {
      assert.equal(walkable(route[i]), true)
      if (i) for (let j = 0; j <= 10; j++) {
        const point = { x: route[i - 1].x + (route[i].x - route[i - 1].x) * j / 10, z: route[i - 1].z + (route[i].z - route[i - 1].z) * j / 10 }
        assert.equal(walkable(point), true, 'route must not cut through obstacle corners')
      }
    }
  }
})

test('walking stops at buildings and the island boundary', () => {
  let point = { x: -6, z: 0 }
  for (let i = 0; i < 80; i++) point = moveWithCollision(point, 0, -.1)
  assert.ok(point.z > -2.3 && point.z < -2)
  point = { ...START }
  for (let i = 0; i < 250; i++) point = moveWithCollision(point, .1, 0)
  assert.ok(point.x <= 9.72)
  assert.equal(walkable(point), true)
})

test('interaction prompts follow proximity and stop offering invited friends', () => {
  assert.equal(nearbyInteraction(START, freshDay()), null)
  for (const task of TASKS) assert.equal(nearbyInteraction(task.point, freshDay()).id, task.id)
  const friend = FRIENDS[0]
  assert.equal(nearbyInteraction(friend.point, freshDay()).id, friend.id)
  assert.equal(nearbyInteraction(friend.point, inviteFriend(freshDay(), friend.id)), null)
})
