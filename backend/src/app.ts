import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { errorHandler } from './middleware/errorHandler'
import { notFoundHandler } from './middleware/notFoundHandler'
import { apiRateLimiter } from './middleware/rateLimiter'
import auditRoutes from './routes/auditRoutes'
import authRoutes from './routes/authRoutes'
import dashboardRoutes from './routes/dashboardRoutes'
import healthRoutes from './routes/healthRoutes'
import teamRoutes from './routes/teamRoutes'
import templateRoutes from './routes/templateRoutes'
import userRoutes from './routes/userRoutes'

const app = express()

const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173'

app.use(helmet())
app.use(cors({ origin: frontendUrl }))
app.use(express.json())
app.use('/api', apiRateLimiter)

app.use('/api/health', healthRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/audit-logs', auditRoutes)
app.use('/api/users', userRoutes)
app.use('/api/teams', teamRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/templates', templateRoutes)

app.use(notFoundHandler)
app.use(errorHandler)

export default app
