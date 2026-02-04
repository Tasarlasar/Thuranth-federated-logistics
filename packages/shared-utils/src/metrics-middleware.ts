import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { recordHttpRequest } from './metrics';

@Injectable()
export class MetricsMiddleware implements NestMiddleware {
  constructor(private readonly serviceName: string) {}

  use(req: Request, res: Response, next: NextFunction) {
    const startTime = Date.now();

    res.on('finish', () => {
      const duration = (Date.now() - startTime) / 1000; // Convert to seconds
      const route = req.route?.path || req.path;
      
      recordHttpRequest(
        req.method,
        route,
        res.statusCode,
        duration,
        this.serviceName
      );
    });

    next();
  }
}

// Factory function to create middleware with service name
export function createMetricsMiddleware(serviceName: string) {
  @Injectable()
  class DynamicMetricsMiddleware implements NestMiddleware {
    use(req: Request, res: Response, next: NextFunction) {
      const startTime = Date.now();

      res.on('finish', () => {
        const duration = (Date.now() - startTime) / 1000; // Convert to seconds
        const route = req.route?.path || req.path;
        
        recordHttpRequest(
          req.method,
          route,
          res.statusCode,
          duration,
          serviceName
        );
      });

      next();
    }
  }
  
  return DynamicMetricsMiddleware;
}