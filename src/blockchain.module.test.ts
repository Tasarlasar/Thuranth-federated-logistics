import { Test, TestingModule } from '@nestjs/testing';
import { ConfigModule } from '@nestjs/config';
import { BlockchainModule } from './blockchain.module';

describe('BlockchainModule', () => {
  let module: TestingModule;

  beforeEach(async () => {
    module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          envFilePath: '.env',
        }),
        BlockchainModule,
      ],
    }).compile();
  });

  it('should be defined', () => {
    expect(module).toBeDefined();
  });

  it('should have all required controllers', () => {
    const controllers = module.get('CustodyController');
    expect(controllers).toBeDefined();
  });

  afterEach(async () => {
    if (module) {
      await module.close();
    }
  });
});