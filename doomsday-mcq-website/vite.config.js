import { defineConfig } from 'vite'

export default defineConfig({
  envPrefix: ['VITE_', 'NEXT_PUBLIC_SUPABASE_'],
  server: { port: 3000, strictPort: true, allowedHosts: ['doomsday-mcq-website-07e6ab0615fb2068.v0.build', 'sb-q5dwl6n96hu1.vercel.run'] },
})
