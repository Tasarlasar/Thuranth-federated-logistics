import { Request, Response } from 'express';
import { blockchainService, ParcelData, CustodyTransfer } from '../blockchain-service';
import Joi from 'joi';

// Validation schemas
const parcelSchema = Joi.object({
  trackingId: Joi.string().required(),
  senderOrg: Joi.string().required(),
  recipientInfo: Joi.object({
    name: Joi.string().required(),
    address: Joi.string().required(),
    phone: Joi.string().required()
  }).required(),
  parcelDetails: Joi.object({
    weight: Joi.number().positive().required(),
    dimensions: Joi.string().required(),
    category: Joi.string().valid('SMALL', 'MEDIUM', 'LARGE').required(),
    specialHandling: Joi.array().items(Joi.string()).default([])
  }).required(),
  slaDeadline: Joi.string().isoDate().required()
});

const custodyTransferSchema = Joi.object({
  trackingId: Joi.string().required(),
  newCustodian: Joi.string().required(),
  newOrganization: Joi.string().required(),
  location: Joi.string().required(),
  action: Joi.string().valid(
    'ASSIGNED_TO_DRIVER',
    'PICKED_UP',
    'IN_TRANSIT',
    'DELIVERED',
    'RETURNED',
    'DAMAGED'
  ).required(),
  proofData: Joi.object().optional()
});

const statusUpdateSchema = Joi.object({
  trackingId: Joi.string().required(),
  newStatus: Joi.string().required(),
  location: Joi.string().required(),
  additionalData: Joi.object().optional()
});

export class BlockchainController {
  
  // Create parcel on blockchain
  async createParcel(req: Request, res: Response): Promise<void> {
    try {
      const { error, value } = parcelSchema.validate(req.body);
      if (error) {
        res.status(400).json({
          success: false,
          error: 'Validation error',
          details: error.details
        });
        return;
      }

      const parcelData: ParcelData = value;
      const result = await blockchainService.createParcel(parcelData);

      if (result.success) {
        res.status(201).json({
          success: true,
          message: 'Parcel created successfully on blockchain',
          data: result.data,
          txId: result.txId
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to create parcel on blockchain',
          details: result.error
        });
      }
    } catch (error) {
      console.error('Error in createParcel:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }

  // Transfer custody
  async transferCustody(req: Request, res: Response): Promise<void> {
    try {
      const { error, value } = custodyTransferSchema.validate(req.body);
      if (error) {
        res.status(400).json({
          success: false,
          error: 'Validation error',
          details: error.details
        });
        return;
      }

      const transfer: CustodyTransfer = value;
      const result = await blockchainService.transferCustody(transfer);

      if (result.success) {
        res.status(200).json({
          success: true,
          message: 'Custody transferred successfully',
          data: result.data,
          txId: result.txId
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to transfer custody',
          details: result.error
        });
      }
    } catch (error) {
      console.error('Error in transferCustody:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }

  // Update parcel status
  async updateStatus(req: Request, res: Response): Promise<void> {
    try {
      const { error, value } = statusUpdateSchema.validate(req.body);
      if (error) {
        res.status(400).json({
          success: false,
          error: 'Validation error',
          details: error.details
        });
        return;
      }

      const { trackingId, newStatus, location, additionalData } = value;
      const result = await blockchainService.updateParcelStatus(
        trackingId,
        newStatus,
        location,
        additionalData
      );

      if (result.success) {
        res.status(200).json({
          success: true,
          message: 'Status updated successfully',
          data: result.data,
          txId: result.txId
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to update status',
          details: result.error
        });
      }
    } catch (error) {
      console.error('Error in updateStatus:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }

  // Query parcel
  async queryParcel(req: Request, res: Response): Promise<void> {
    try {
      const { trackingId } = req.params;
      
      if (!trackingId) {
        res.status(400).json({
          success: false,
          error: 'Tracking ID is required'
        });
        return;
      }

      const result = await blockchainService.queryParcel(trackingId);

      if (result.success) {
        res.status(200).json({
          success: true,
          data: result.data
        });
      } else {
        res.status(404).json({
          success: false,
          error: 'Parcel not found',
          details: result.error
        });
      }
    } catch (error) {
      console.error('Error in queryParcel:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }

  // Get parcel history
  async getParcelHistory(req: Request, res: Response): Promise<void> {
    try {
      const { trackingId } = req.params;
      
      if (!trackingId) {
        res.status(400).json({
          success: false,
          error: 'Tracking ID is required'
        });
        return;
      }

      const result = await blockchainService.getParcelHistory(trackingId);

      if (result.success) {
        res.status(200).json({
          success: true,
          data: result.data
        });
      } else {
        res.status(404).json({
          success: false,
          error: 'Parcel history not found',
          details: result.error
        });
      }
    } catch (error) {
      console.error('Error in getParcelHistory:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }

  // Verify custody chain
  async verifyCustodyChain(req: Request, res: Response): Promise<void> {
    try {
      const { trackingId } = req.params;
      
      if (!trackingId) {
        res.status(400).json({
          success: false,
          error: 'Tracking ID is required'
        });
        return;
      }

      const result = await blockchainService.verifyCustodyChain(trackingId);

      if (result.success) {
        res.status(200).json({
          success: true,
          data: result.data
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to verify custody chain',
          details: result.error
        });
      }
    } catch (error) {
      console.error('Error in verifyCustodyChain:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }

  // Get compliance report
  async getComplianceReport(req: Request, res: Response): Promise<void> {
    try {
      const { trackingId } = req.params;
      
      if (!trackingId) {
        res.status(400).json({
          success: false,
          error: 'Tracking ID is required'
        });
        return;
      }

      const result = await blockchainService.getComplianceReport(trackingId);

      if (result.success) {
        res.status(200).json({
          success: true,
          data: result.data
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to get compliance report',
          details: result.error
        });
      }
    } catch (error) {
      console.error('Error in getComplianceReport:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }

  // Query parcels by organization
  async queryParcelsByOrg(req: Request, res: Response): Promise<void> {
    try {
      const { organization } = req.params;
      
      if (!organization) {
        res.status(400).json({
          success: false,
          error: 'Organization is required'
        });
        return;
      }

      const result = await blockchainService.queryParcelsByOrg(organization);

      if (result.success) {
        res.status(200).json({
          success: true,
          data: result.data
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to query parcels by organization',
          details: result.error
        });
      }
    } catch (error) {
      console.error('Error in queryParcelsByOrg:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }

  // Query parcels by status
  async queryParcelsByStatus(req: Request, res: Response): Promise<void> {
    try {
      const { status } = req.params;
      
      if (!status) {
        res.status(400).json({
          success: false,
          error: 'Status is required'
        });
        return;
      }

      const result = await blockchainService.queryParcelsByStatus(status);

      if (result.success) {
        res.status(200).json({
          success: true,
          data: result.data
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to query parcels by status',
          details: result.error
        });
      }
    } catch (error) {
      console.error('Error in queryParcelsByStatus:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }

  // Health check
  async healthCheck(req: Request, res: Response): Promise<void> {
    try {
      const health = await blockchainService.healthCheck();
      
      const statusCode = health.status === 'healthy' ? 200 : 503;
      res.status(statusCode).json({
        service: 'blockchain-service',
        status: health.status,
        connected: health.connected,
        timestamp: new Date().toISOString(),
        error: health.error
      });
    } catch (error) {
      console.error('Error in healthCheck:', error);
      res.status(503).json({
        service: 'blockchain-service',
        status: 'unhealthy',
        connected: false,
        timestamp: new Date().toISOString(),
        error: 'Health check failed'
      });
    }
  }
}

export const blockchainController = new BlockchainController();