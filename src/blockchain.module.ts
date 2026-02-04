import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { FabricService } from './services/fabric.service';
import { CustodyController } from './controllers/custody.controller';
import { DecisionController } from './controllers/decision.controller';
import { TrustController } from './controllers/trust.controller';
import { AuditController } from './controllers/audit.controller';
import { CustodyService } from './services/custody.service';
import { DecisionService } from './services/decision.service';
import { TrustService } from './services/trust.service';
import { AuditService } from './services/audit.service';
import { BackupService } from './services/backup.service';
import { RetryService } from './services/retry.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
  ],
  controllers: [
    CustodyController,
    DecisionController,
    TrustController,
    AuditController,
  ],
  providers: [
    FabricService,
    CustodyService,
    DecisionService,
    TrustService,
    AuditService,
    BackupService,
    RetryService,
  ],
  exports: [
    FabricService,
    CustodyService,
    DecisionService,
    TrustService,
    AuditService,
  ],
})
export class BlockchainModule {}