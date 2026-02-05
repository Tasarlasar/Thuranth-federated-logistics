// Smart API Configuration
// Automatically detects environment and uses appropriate endpoints

interface ApiConfig {
  baseUrl: string;
  wsUrl: string;
  isLocal: boolean;
  environment: 'local' | 'vercel-with-local-backend' | 'vercel-with-vercel-backend';
}

function getApiConfig(): ApiConfig {
  const hostname = window.location.hostname;
  const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1';
  const isVercel = hostname.includes('vercel.app');
  
  // Local development (localhost:3000)
  if (isLocalhost) {
    return {
      baseUrl: 'http://localhost:3001/api',
      wsUrl: 'ws://localhost:3001',
      isLocal: true,
      environment: 'local'
    };
  }
  
  // Production on Vercel - use Vercel API functions instead of localhost
  if (isVercel) {
    return {
      baseUrl: `${window.location.origin}/api`,
      wsUrl: `wss://${hostname}/api/ws`,
      isLocal: false,
      environment: 'vercel-with-vercel-backend'
    };
  }
  
  // Fallback
  return {
    baseUrl: '/api',
    wsUrl: `wss://${hostname}/api/ws`,
    isLocal: false,
    environment: 'vercel-with-vercel-backend'
  };
}

export const apiConfig = getApiConfig();

// Log configuration for debugging
console.log('🔧 API Configuration:', {
  hostname: window.location.hostname,
  baseUrl: apiConfig.baseUrl,
  wsUrl: apiConfig.wsUrl,
  environment: apiConfig.environment,
  isLocal: apiConfig.isLocal
});

// Export individual values for convenience
export const API_BASE_URL = apiConfig.baseUrl;
export const WS_URL = apiConfig.wsUrl;
export const IS_LOCAL = apiConfig.isLocal;