import { defineConfig } from 'vite'
import { createQuizApi } from './server/quiz-api.js'

/**
 * Serves the bundled quiz API from the Vite dev and preview servers, so the
 * game works out of the box without starting a second process.
 *
 * @returns {import('vite').Plugin} Vite plugin
 */
function quizApiPlugin () {
  const api = createQuizApi({ basePath: '/api' })

  return {
    name: 'quiz-api',
    configureServer: (server) => { server.middlewares.use(api) },
    configurePreviewServer: (server) => { server.middlewares.use(api) }
  }
}

export default defineConfig({
  root: 'src',
  envDir: '..',
  plugins: [quizApiPlugin()],
  build: {
    outDir: '../dist',
    emptyOutDir: true
  }
})
