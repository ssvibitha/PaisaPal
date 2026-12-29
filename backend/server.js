import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import adminRouter from './routes/admin.js'
import aiRouter from './routes/ai.js'

dotenv.config()

const app = express()

const deployedFrontendOrigin = 'https://paisapal-two.vercel.app'
const configuredFrontendOrigin = process.env.FRONTEND_URL
const allowedOrigins = new Set(
    [
        deployedFrontendOrigin,
        configuredFrontendOrigin,
        'http://localhost:5173',
        'http://127.0.0.1:5173',
    ].filter(Boolean),
)

app.use(
    cors({
        origin(origin, callback) {
            if (!origin || allowedOrigins.has(origin)) {
                callback(null, true)
                return
            }
            callback(new Error(`CORS origin denied: ${origin}`))
        },
        methods: ['GET', 'POST', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
    }),
)
app.use(express.json())

app.get('/', (req, res) => {
    res.send('PaisaPal API is running!')
})

app.use('/api/ai', aiRouter)
app.use('/api/admin', adminRouter)

const PORT = process.env.PORT || 5000

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`)
})

export default app