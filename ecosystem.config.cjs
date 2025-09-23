module.exports = {
  apps: [
    {
      name: 'vite-app',
      script: 'node_modules/.bin/vite',
      args: '--port 5177',
      cwd: '/home/ec2-user/seha/client',
      watch: true,
      env: {
        NODE_ENV: 'development',
      },
      env_production: {
        NODE_ENV: 'production',
      }
    },
    {
      name: 'seha-server',
      script: './server.mjs',
      cwd: '/home/ec2-user/seha',
      watch: true,
      env: {
        NODE_ENV: 'development',
        PORT: 4000
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 4000
      }
    }
  ]
};