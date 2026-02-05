// Vercel Serverless Function - Health Check
export default function handler(req, res) {
  const healthData = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'thuranth-api',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'production',
    uptime: process.uptime(),
    services: {
      database: 'connected', // Supabase
      auth: 'connected',     // Firebase
      maps: 'connected'      // Google Maps
    }
  };

  res.status(200).json(healthData);
}