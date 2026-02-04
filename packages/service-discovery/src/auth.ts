import { createHash, randomBytes } from 'crypto';

export interface ServiceAuthConfig {
  serviceName: string;
  secretKey: string;
  tokenExpirationMs: number;
}

export interface ServiceToken {
  serviceName: string;
  timestamp: number;
  nonce: string;
  signature: string;
}

export class ServiceAuthenticator {
  private config: ServiceAuthConfig;

  constructor(config: ServiceAuthConfig) {
    this.config = config;
  }

  generateToken(): string {
    const timestamp = Date.now();
    const nonce = randomBytes(16).toString('hex');
    
    const payload = `${this.config.serviceName}:${timestamp}:${nonce}`;
    const signature = this.createSignature(payload);
    
    const token: ServiceToken = {
      serviceName: this.config.serviceName,
      timestamp,
      nonce,
      signature,
    };

    return Buffer.from(JSON.stringify(token)).toString('base64');
  }

  validateToken(tokenString: string, expectedServiceName?: string): boolean {
    try {
      const tokenData = JSON.parse(Buffer.from(tokenString, 'base64').toString());
      const token: ServiceToken = tokenData;

      // Check if token is expired
      if (Date.now() - token.timestamp > this.config.tokenExpirationMs) {
        return false;
      }

      // Check service name if specified
      if (expectedServiceName && token.serviceName !== expectedServiceName) {
        return false;
      }

      // Verify signature
      const payload = `${token.serviceName}:${token.timestamp}:${token.nonce}`;
      const expectedSignature = this.createSignature(payload);
      
      return token.signature === expectedSignature;
    } catch (error) {
      return false;
    }
  }

  private createSignature(payload: string): string {
    return createHash('sha256')
      .update(payload + this.config.secretKey)
      .digest('hex');
  }

  getServiceName(): string {
    return this.config.serviceName;
  }
}

export function createServiceAuthHeaders(authenticator: ServiceAuthenticator): Record<string, string> {
  return {
    'x-service-token': authenticator.generateToken(),
    'x-service-name': authenticator.getServiceName(),
  };
}

export function validateServiceAuth(
  headers: Record<string, string>, 
  authenticator: ServiceAuthenticator,
  expectedServiceName?: string
): boolean {
  const token = headers['x-service-token'];
  if (!token) {
    return false;
  }

  return authenticator.validateToken(token, expectedServiceName);
}