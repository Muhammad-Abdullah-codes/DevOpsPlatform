const express = require('express')

const app = express()
app.use(express.json())

app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: '{{PROJECT_NAME}}',
  })
})

app.get('/api/info', (_req, res) => {
  res.status(200).json({
    name: '{{PROJECT_NAME}}',
    description: '{{PROJECT_DESCRIPTION}}',
    team: '{{TEAM_NAME}}',
    environment: '{{ENVIRONMENT}}',
    version: '1.0.0',
    runtime: 'node',
  })
})

module.exports = app
