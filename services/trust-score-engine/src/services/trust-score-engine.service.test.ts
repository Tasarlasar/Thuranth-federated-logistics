import { Test, TestingModule } from '@nestjs/testing';
import { TrustScoreEngineService } from './trust-score-engine.service';
import { EvidenceProcessorService } from './evidence-processor.service';
import { ScoreCalculatorService } from './score-calculator.service';
import { TrustScoreRepository, PartnerRepository } from '@thuranth/database';

describe('TrustScoreEngineService', () => {
  let service: TrustScoreEngineService;
  let mockTrustScoreRepository: jest.Mocked<TrustScoreRepository>;
  let mockPartnerRepository: jest.Mocked<PartnerRepository>;

  beforeEach(async () => {
    // Create mock repositories
    mockTrustScoreRepository = {
      findCurrentByPartner: jest.fn(),
      findHistoryByPartner: jest.fn(),
      calculateTrend: jest.fn(),
      createWithEvidence: jest.fn(),
    } as any;

    mockPartnerRepository = {
      findActive: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TrustScoreEngineService,
        EvidenceProcessorService,
        ScoreCalculatorService,
        {
          provide: TrustScoreRepository,
          useValue: mockTrustScoreRepository,
        },
        {
          provide: PartnerRepository,
          useValue: mockPartnerRepository,
        },
      ],
    }).compile();

    service = module.get<TrustScoreEngineService>(TrustScoreEngineService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should get trust score methodology', async () => {
    const methodology = await service.getTrustScoreMethodology();
    
    expect(methodology).toBeDefined();
    expect(methodology.componentWeights).toBeDefined();
    expect(methodology.evidenceTypes).toBeDefined();
    expect(methodology.calculationMethod).toBeDefined();
    expect(methodology.recencyFactor).toBeDefined();
    
    // Verify component weights sum to 1.0
    const totalWeight = Object.values(methodology.componentWeights)
      .reduce((sum, component) => sum + component.weight, 0);
    expect(totalWeight).toBeCloseTo(1.0, 2);
  });

  it('should return null for non-existent partner trust score', async () => {
    mockTrustScoreRepository.findCurrentByPartner.mockResolvedValue(null);
    
    const result = await service.getCurrentTrustScore('non-existent-partner');
    
    expect(result).toBeNull();
    expect(mockTrustScoreRepository.findCurrentByPartner).toHaveBeenCalledWith('non-existent-partner');
  });
});