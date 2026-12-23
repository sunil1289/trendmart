// Entry point used by Vercel / `node index.js`. Same wiring as servers/db-server.js.
import './config/env.js'
import { startApp } from './app.js'
import { buildApp } from './servers/build-app.js'

const { app } = buildApp()

if (!process.env.VERCEL) await startApp(app)

export default app
