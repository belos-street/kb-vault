import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// 与知识库站点同级部署：/kb-vault/agent-fullstack/
export default defineConfig({
  base: '/kb-vault/agent-fullstack/',
  plugins: [react()],
  build: {
    // 18 篇讲义 + Shiki 语法高亮 + KaTeX 一次性打包：主 chunk 约 1.1 MB，
    // gzip 后约 356 KB。教学站点按篇懒加载收益有限，接受该体积并显式记录。
    chunkSizeWarningLimit: 1200
  }
})
