import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditService } from './services/audit.service';
import { ComplianceService } from './services/compliance.service';
import { ReportingService } from './services/reporting.service';
import { AuditController } from './controllers/audit.controller';
import { ComplianceController } from './controllers/compliance.controller';
import { ReportingController } from './controllers/reporting.controller';
import { HealthController } from './controllers/health.controller';
import { AuditRepository } from '../../../packages/database/src';
import { AuditLog, ComplianceViolation } from '../../../packages/database/src';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432'),
      username: process.env.DB_USERNAME || 'postgres',
      password: process.env.DB_PASSWORD || 'password',
      database: process.env.DB_NAME || 'thuranth',
      entities: [AuditLog, ComplianceViolation],
      synchronize: process.env.NODE_ENV !== 'production',
    }),
    TypeOrmModule.forFeature([AuditLog, ComplianceViolation]),
  ],
  controllers: [AuditController, ComplianceController, ReportingController, HealthController],
  providers: [AuditService, ComplianceService, ReportingService, AuditRepository],
  exports: [AuditService, ComplianceService, ReportingService],
})
export class AuditServiceModule {}