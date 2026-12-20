/** @type {import('next').NextConfig} */
export default {
  output: 'standalone',
  env: {
    DB_HOST: process.env.DB_HOST,
    DB_PORT: process.env.DB_PORT,
    DB_NAME: process.env.DB_NAME,
    DB_USER: process.env.DB_USER,
    DB_PASS: process.env.DB_PASS,
    JWT_SECRET: process.env.JWT_SECRET,
    CRON_SECRET: process.env.CRON_SECRET,
    STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
  },
  async redirects() {
    return [
      { source: '/admin/stripe', destination: '/admin/integrations', permanent: true },
    ];
  },
};
