import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class RequestTimingMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const startTime = Date.now();
    (req as any).startTime = startTime;

    // Add correlation ID if not present
    if (!req.headers['x-correlation-id']) {
      req.headers['x-correlation-id'] = this.generateCorrelationId();
    }

    // Add request ID
    req.headers['x-request-id'] = this.generateRequestId();

    res.on('finish', () => {
      const duration = Date.now() - startTime;
      console.log(`${req.method} ${req.url} - ${res.statusCode} - ${duration}ms`);
    });

    next();
  }

  private generateCorrelationId(): string {
    return `corr-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateRequestId(): string {
    return `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}