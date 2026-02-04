import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ServiceAuthenticator, validateServiceAuth } from '../auth';

@Injectable()
export class ServiceAuthGuard implements CanActivate {
  private authenticator: ServiceAuthenticator;

  constructor(serviceName: string, secretKey?: string) {
    this.authenticator = new ServiceAuthenticator({
      serviceName,
      secretKey: secretKey || process.env.SERVICE_SECRET_KEY || 'default-secret',
      tokenExpirationMs: 300000, // 5 minutes
    });
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const headers = request.headers;

    // Allow internal health checks
    if (request.url === '/health' || request.url === '/api/v1/health') {
      return true;
    }

    // Check for service authentication
    const isAuthenticated = validateServiceAuth(headers, this.authenticator);
    
    if (!isAuthenticated) {
      throw new UnauthorizedException('Invalid service authentication');
    }

    // Add service info to request
    request.serviceAuth = {
      serviceName: headers['x-service-name'],
      authenticated: true,
    };

    return true;
  }
}