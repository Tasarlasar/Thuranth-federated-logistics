import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ProxyController } from './controllers/proxy.controller';
import { AuthController } from './controllers/auth.controller';
import { HealthController } from './controllers/health.controller';
import { MetricsController } from './controllers/metrics.controller';
import { WorkflowController } from './controllers/workflow.controller';
import { AuthService } from './services/auth.service';
import { ProxyService } from './services/proxy.service';
import { ServiceDiscoveryService } from './services/service-discovery.service';
import { WorkflowService } from './services/workflow.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { LocalStrategy } from './strategies/local.strategy';
import { AuthGuard } from './guards/auth.guard';
import { RateLimitGuard } from './guards/rate-limit.guard';
import { createMetricsMiddleware } from '@thuranth/shared-utils';

@Module({
  imports: [
    // Rate limiting
    ThrottlerModule.forRoot([
      {
        name: 'short',
        ttl: 1000, // 1 second
        limit: 10, // 10 requests per second
      },
      {
        name: 'medium',
        ttl: 60000, // 1 minute
        limit: 100, // 100 requests per minute
      },
      {
        name: 'long',
        ttl: 900000, // 15 minutes
        limit: 1000, // 1000 requests per 15 minutes
      },
    ]),
    
    // JWT authentication
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'your-secret-key',
      signOptions: {
        expiresIn: process.env.JWT_EXPIRES_IN || '24h',
      },
    }),
  ],
  controllers: [
    ProxyController,
    AuthController,
    HealthController,
    MetricsController,
    WorkflowController,
  ],
  providers: [
    ServiceDiscoveryService,
    AuthService,
    ProxyService,
    WorkflowService,
    JwtStrategy,
    LocalStrategy,
    AuthGuard,
    RateLimitGuard,
  ],
  exports: [AuthService, ServiceDiscoveryService, WorkflowService],
})
export class ApiGatewayModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    const MetricsMiddleware = createMetricsMiddleware('api-gateway');
    consumer.apply(MetricsMiddleware).forRoutes('*');
  }
}