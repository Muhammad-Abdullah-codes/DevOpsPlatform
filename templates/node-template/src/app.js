const express = require('express')

const app = express()
app.use(express.json())

app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'node-template',
  })
})

app.get('/api/info', (_req, res) => {
  res.status(200).json({
    name: 'node-template',
    description: 'Node.js Express REST API template',
    version: '1.0.0',
    runtime: 'node',
  })
})

module.exports = app
