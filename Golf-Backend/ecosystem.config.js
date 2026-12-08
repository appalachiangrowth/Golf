/**
 * PM2 process file — runs the API and the Next.js website side by side.
 *
 *   cd Golf/Golf-Backend && npm ci && npx prisma migrate deploy && npx prisma db seed && npm run build
 *   cd .. && npm ci && npm run build
 *   cd Golf-Backend && pm2 start ecosystem.config.js && pm2 save
 *
 * Monorepo layout: the API lives in Golf/Golf-Backend, the website is its parent folder (Golf).
 */
module.exports = {
  apps: [
    {
      name: 'salemgolfzone-api',
      cwd: __dirname,
      script: 'dist/main.js',
      instances: 1, // the bot keeps per-guest ordering in memory; scale with care
      exec_mode: 'fork',
      env: { NODE_ENV: 'production' },
      max_memory_restart: '400M',
      time: true,
    },
    {
      name: 'salemgolfzone-web',
      cwd: require('path').join(__dirname, '..'), // the Next.js site (Golf/)
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3000',
      env: { NODE_ENV: 'production' },
      max_memory_restart: '600M',
      time: true,
    },
  ],
};
