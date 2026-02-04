import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { TrustScoreEngineService } from './services/trust-score-engine.service';
import { TrustScoreController } from './controllers/trust-score.controller';
import { HealthController } from './controllers/health.controller';
import { EvidenceProcessorService } from './services/evidence-processor.service';
import { ScoreCalculatorService } from './services/score-calculator.service';
import { TrustScoreRepository, PartnerRepository } from '@thuranth/database';

@Module({
  imports: [ScheduleModule.forRoot()],
  controllers: [TrustScoreController, HealthController],
  providers: [
    TrustScoreEngineService,
    EvidenceProcessorService,
    ScoreCalculatorService,
    TrustScoreRepository,
    PartnerRepository,
  ],
  exports: [TrustScoreEngineService],
})
export class TrustScoreEngineModule {}