const { test, describe, beforeEach, after } = require('node:test')
const assert = require('node:assert')
const supertest = require('supertest')
const bcrypt = require('bcrypt')
const mongoose = require('mongoose')
const app = require('../app')
const User = require('../models/user')

const api = supertest(app)

describe('user creation works as intended', () => {
  beforeEach(async () => {
    await User.deleteMany({})
    const passwordHash = await bcrypt.hash('sekret', 10)
    const user = new User({ username: 'root', name: 'Root', passwordHash })
    await user.save()
  })

  test('creation succeeds with a not used username', async () => {
    const usersAtStart = await User.find({})

    const newUser = {
      username: 'testy',
      name: 'Testy Person',
      password: 'password123',
    }

    await api
      .post('/api/users')
      .send(newUser)
      .expect(201)
      .expect('Content-Type', /application\/json/)

    const usersAtEnd = await User.find({})
    assert.strictEqual(usersAtEnd.length, usersAtStart.length + 1)

    const usernames = usersAtEnd.map((u) => u.username)
    assert.ok(usernames.includes(newUser.username))
  })

  test('creation fails with status 400 if username is already taken', async () => {
    const usersAtStart = await User.find({})

    const newUser = { username: 'root', name: 'Test Root', password: '1234' }

    const result = await api
      .post('/api/users')
      .send(newUser)
      .expect(400)
      .expect('Content-Type', /application\/json/)

    assert.ok(result.body.error.includes('expected `username` to be unique'))

    const usersAtEnd = await User.find({})
    assert.strictEqual(usersAtEnd.length, usersAtStart.length)
  })

  test('creation fails with status 400 if username is too short', async () => {
    const newUser = { username: 'a', name: 'Test', password: '1234' }

    const result = await api.post('/api/users').send(newUser).expect(400)

    assert.ok(result.body.error)
  })

  test('creation fails with status 400 if username is missing', async () => {
    const newUser = { name: 'Test', password: '1234' }

    const result = await api.post('/api/users').send(newUser).expect(400)

    assert.ok(result.body.error)
  })

  test('creation fails with status 400 if password is too short', async () => {
    const newUser = { username: 'testname', name: 'Test', password: '1' }

    const result = await api.post('/api/users').send(newUser).expect(400)

    assert.ok(result.body.error.includes('at least 3 characters'))
  })

  test('creation fails with status 400 if password is missing', async () => {
    const newUser = { username: 'testname', name: 'Test' }

    const result = await api.post('/api/users').send(newUser).expect(400)

    assert.ok(result.body.error)
  })
})

after(async () => {
  await mongoose.connection.close()
})
