import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery } from '@nestjs/swagger';
import { IsString, IsOptional, IsObject, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { CustodyService, CustodyTransferRequest } from '../services/custody.service';

class LocationDto {
  @IsOptional()
  latitude?: number;

  @IsOptional()
  longitude?: number;

  @IsOptional()
  @IsString()
  address?: string;
}

class CustodyTransferDto {
  @IsString()
  parcelId: string;

  @IsString()
  fromEntity: string;

  @IsString()
  toEntity: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => LocationDto)
  location?: LocationDto;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

@ApiTags('custody')
@Controller('custody')
export class CustodyController {
  private readonly logger = new Logger(CustodyController.name);

  constructor(private readonly custodyService: CustodyService) {}

  @Post('transfer')
  @ApiOperation({ summary: 'Record a custody transfer' })
  @ApiResponse({ status: 201, description: 'Custody transfer recorded successfully' })
  @ApiResponse({ status: 400, description: 'Invalid request data' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async recordCustodyTransfer(@Body() transferDto: CustodyTransferDto) {
    try {
      this.logger.log(`Recording custody transfer for parcel ${transferDto.parcelId}`);
      
      const request: CustodyTransferRequest = {
        parcelId: transferDto.parcelId,
        fromEntity: transferDto.fromEntity,
        toEntity: transferDto.toEntity,
        location: transferDto.location,
        metadata: transferDto.metadata,
      };

      const result = await this.custodyService.recordCustodyTransfer(request);
      
      this.logger.log(`Custody transfer recorded: ${result.transferId}`);
      return {
        success: true,
        data: result,
        message: 'Custody transfer recorded successfully',
      };
    } catch (error) {
      this.logger.error('Failed to record custody transfer:', error);
      throw new HttpException(
        {
          success: false,
          message: error.message || 'Failed to record custody transfer',
          error: error.name || 'CustodyTransferError',
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('transfer/:transferId')
  @ApiOperation({ summary: 'Get custody transfer by ID' })
  @ApiParam({ name: 'transferId', description: 'The custody transfer ID' })
  @ApiResponse({ status: 200, description: 'Custody transfer retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Custody transfer not found' })
  async getCustodyTransfer(@Param('transferId') transferId: string) {
    try {
      this.logger.log(`Getting custody transfer: ${transferId}`);
      
      const result = await this.custodyService.getCustodyTransfer(transferId);
      
      return {
        success: true,
        data: result,
        message: 'Custody transfer retrieved successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to get custody transfer ${transferId}:`, error);
      
      const status = error.message.includes('does not exist') 
        ? HttpStatus.NOT_FOUND 
        : HttpStatus.INTERNAL_SERVER_ERROR;
      
      throw new HttpException(
        {
          success: false,
          message: error.message || 'Failed to get custody transfer',
          error: error.name || 'CustodyRetrievalError',
        },
        status,
      );
    }
  }

  @Get('parcel/:parcelId/history')
  @ApiOperation({ summary: 'Get complete custody history for a parcel' })
  @ApiParam({ name: 'parcelId', description: 'The parcel ID' })
  @ApiResponse({ status: 200, description: 'Custody history retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Parcel not found' })
  async getParcelCustodyHistory(@Param('parcelId') parcelId: string) {
    try {
      this.logger.log(`Getting custody history for parcel: ${parcelId}`);
      
      const result = await this.custodyService.getParcelCustodyHistory(parcelId);
      
      return {
        success: true,
        data: result,
        message: 'Custody history retrieved successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to get custody history for parcel ${parcelId}:`, error);
      throw new HttpException(
        {
          success: false,
          message: error.message || 'Failed to get custody history',
          error: error.name || 'CustodyHistoryError',
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('parcel/:parcelId/current-holder')
  @ApiOperation({ summary: 'Get current custody holder for a parcel' })
  @ApiParam({ name: 'parcelId', description: 'The parcel ID' })
  @ApiResponse({ status: 200, description: 'Current custody holder retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Parcel not found' })
  async getCurrentCustodyHolder(@Param('parcelId') parcelId: string) {
    try {
      this.logger.log(`Getting current custody holder for parcel: ${parcelId}`);
      
      const result = await this.custodyService.getCurrentCustodyHolder(parcelId);
      
      return {
        success: true,
        data: result,
        message: 'Current custody holder retrieved successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to get current custody holder for parcel ${parcelId}:`, error);
      
      const status = error.message.includes('not found') 
        ? HttpStatus.NOT_FOUND 
        : HttpStatus.INTERNAL_SERVER_ERROR;
      
      throw new HttpException(
        {
          success: false,
          message: error.message || 'Failed to get current custody holder',
          error: error.name || 'CustodyHolderError',
        },
        status,
      );
    }
  }

  @Get('parcel/:parcelId/verify')
  @ApiOperation({ summary: 'Verify custody chain integrity for a parcel' })
  @ApiParam({ name: 'parcelId', description: 'The parcel ID' })
  @ApiResponse({ status: 200, description: 'Custody chain verification completed' })
  async verifyCustodyChain(@Param('parcelId') parcelId: string) {
    try {
      this.logger.log(`Verifying custody chain for parcel: ${parcelId}`);
      
      const result = await this.custodyService.verifyCustodyChain(parcelId);
      
      return {
        success: true,
        data: result,
        message: 'Custody chain verification completed',
      };
    } catch (error) {
      this.logger.error(`Failed to verify custody chain for parcel ${parcelId}:`, error);
      throw new HttpException(
        {
          success: false,
          message: error.message || 'Failed to verify custody chain',
          error: error.name || 'CustodyVerificationError',
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('entity/:entityId/transfers')
  @ApiOperation({ summary: 'Query custody transfers by entity' })
  @ApiParam({ name: 'entityId', description: 'The entity ID' })
  @ApiQuery({ name: 'role', required: false, enum: ['from', 'to', 'any'], description: 'Entity role in transfers' })
  @ApiResponse({ status: 200, description: 'Custody transfers retrieved successfully' })
  async queryCustodyTransfersByEntity(
    @Param('entityId') entityId: string,
    @Query('role') role: 'from' | 'to' | 'any' = 'any',
  ) {
    try {
      this.logger.log(`Querying custody transfers for entity: ${entityId}, role: ${role}`);
      
      const result = await this.custodyService.queryCustodyTransfersByEntity(entityId, role);
      
      return {
        success: true,
        data: result,
        message: 'Custody transfers retrieved successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to query custody transfers for entity ${entityId}:`, error);
      throw new HttpException(
        {
          success: false,
          message: error.message || 'Failed to query custody transfers',
          error: error.name || 'CustodyQueryError',
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('statistics')
  @ApiOperation({ summary: 'Get custody statistics for a time period' })
  @ApiQuery({ name: 'startDate', description: 'Start date (ISO string)' })
  @ApiQuery({ name: 'endDate', description: 'End date (ISO string)' })
  @ApiResponse({ status: 200, description: 'Custody statistics retrieved successfully' })
  async getCustodyStatistics(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    try {
      if (!startDate || !endDate) {
        throw new Error('Start date and end date are required');
      }

      this.logger.log(`Getting custody statistics from ${startDate} to ${endDate}`);
      
      const result = await this.custodyService.getCustodyStatistics(startDate, endDate);
      
      return {
        success: true,
        data: result,
        message: 'Custody statistics retrieved successfully',
      };
    } catch (error) {
      this.logger.error('Failed to get custody statistics:', error);
      throw new HttpException(
        {
          success: false,
          message: error.message || 'Failed to get custody statistics',
          error: error.name || 'CustodyStatisticsError',
        },
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  @Post('sync')
  @ApiOperation({ summary: 'Sync pending local custody transfers to blockchain' })
  @ApiResponse({ status: 200, description: 'Sync completed' })
  async syncPendingTransfers() {
    try {
      this.logger.log('Starting sync of pending custody transfers');
      
      const result = await this.custodyService.syncPendingTransfers();
      
      return {
        success: true,
        data: result,
        message: `Sync completed: ${result.synced} synced, ${result.failed} failed`,
      };
    } catch (error) {
      this.logger.error('Failed to sync pending transfers:', error);
      throw new HttpException(
        {
          success: false,
          message: error.message || 'Failed to sync pending transfers',
          error: error.name || 'CustodySyncError',
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}