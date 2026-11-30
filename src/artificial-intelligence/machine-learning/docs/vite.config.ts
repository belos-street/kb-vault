import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// 与知识库站点同级部署：/kb-vault/ml-principles/
export default defineConfig({
  base: '/kb-vault/ml-principles/',
  plugins: [react()]
})
