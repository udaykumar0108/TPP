import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

const htmlPage = (page: string) => fileURLToPath(new URL(page, import.meta.url))

// Configures Vite to build the React app and process Tailwind CSS.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
  },
  build: {
    rollupOptions: {
      input: {
        index: htmlPage('./index.html'),
        opportunities: htmlPage('./opportunities.html'),
        login: htmlPage('./login.html'),
        'company-profile': htmlPage('./company-profile.html'),
        'recruiter-management': htmlPage('./recruiter-management.html'),
        'job-application-management': htmlPage('./job-application-management.html'),
        'recruitment-activity': htmlPage('./recruitment-activity.html'),
        'hr-dashboard': htmlPage('./hr-dashboard.html'),
        'tpo-dashboard': htmlPage('./tpo-dashboard.html'),
        'tpo-interview-list': htmlPage('./tpo-interview-list.html'),
        'college-directory': htmlPage('./college-directory.html'),
      },
    },
  },
})