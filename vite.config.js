import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Vercel 部署在根路径，GitHub Pages 部署在 /quantum-nexus/ 子路径
const isVercel = process.env.VERCEL === '1' || process.env.VERCEL === 'true'

export default defineConfig({
  base: isVercel ? '/' : '/quantum-nexus/',
  plugins: [
    react(),
    tailwindcss(),
  ],
})
