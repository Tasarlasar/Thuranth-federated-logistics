import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { ConfigurationController } from './controllers/configuration.controller';
import { ConfigurationService } from './services/configuration.service';
import { ValidationService } from './services/validation.service';
import { TemplateService } from './services/template.service';
import { ChangeManagementService } from './services/change-management.service';
import { ConsistencyService } from './services/consistency.service';
import { SeedingService } from './services/seeding.service';
import { ConfigurationEntity } from './entities/configuration.entity';
import { ConfigurationChangeEntity } from './entities/configuration-change.entity';
import { ConfigurationTemplateEntity } from './entities/configuration-template.entity';
import { ConfigurationGateway } from './gateways/configuration.gateway';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'public'),
      serveRoot: '/',
    }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      entities: [ConfigurationEntity, ConfigurationChangeEntity, ConfigurationTemplateEntity],
      synchronize: process.env.NODE_ENV === 'development',
      logging: process.env.NODE_ENV === 'development',
    }),
    TypeOrmModule.forFeature([
      ConfigurationEntity,
      ConfigurationChangeEntity,
      ConfigurationTemplateEntity,
    ]),
  ],
  controllers: [ConfigurationController],
  providers: [
    ConfigurationService,
    ValidationService,
    TemplateService,
    ChangeManagementService,
    ConsistencyService,
    ConfigurationGateway,
    SeedingService,
  ],
  exports: [ConfigurationService],
})
export class ConfigurationServiceModule {}