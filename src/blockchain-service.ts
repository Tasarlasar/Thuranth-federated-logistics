import { Gateway, Wallets, Network, Contract } from 'fabric-network';
import * as path from 'path';
import * as fs from 'fs';

export interface ParcelData {
  trackingId: string;
  senderOrg: string;
  recipientInfo: {
    name: string;
    address: string;
    phone: string;
  };
  parcelDetails: {
    weight: number;
    dimensions: string;
    category: string;
    specialHandling: string[];
  };
  slaDeadline: string;
}

export interface CustodyTransfer {
  trackingId: string;
  newCustodian: string;
  newOrganization: string;
  location: string;
  action: string;
  proofData?: any;
}

export interface BlockchainResponse {
  success: boolean;
  data?: any;
  error?: string;
  txId?: string;
  blockNumber?: number;
}

export class BlockchainService {
  private gateway: Gateway;
  private network: Network | null = null;
  private contract: Contract | null = null;
  private isConnected: boolean = false;

  constructor() {
    this.gateway = new Gateway();
  }

  // Initialize connection to Hyperledger Fabric network
  async initialize(): Promise<void> {
    try {
      console.log('🔗 Initializing Blockchain Service...');

      // Load connection profile
      const ccpPath = path.resolve(__dirname, '..', 'network', 'connection-org1.json');
      if (!fs.existsSync(ccpPath)) {
        throw new Error(`Connection profile not found at ${ccpPath}`);
      }
      
      const ccp = JSON.parse(fs.readFileSync(ccpPath, 'utf8'));

      // Create wallet and import identity
      const walletPath = path.join(process.cwd(), 'wallet');
      const wallet = await Wallets.newFileSystemWallet(walletPath);

      // Check if admin identity exists
      const adminIdentity = await wallet.get('admin');
      if (!adminIdentity) {
        console.log('Admin identity not found in wallet. Please enroll admin first.');
        throw new Error('Admin identity not found');
      }

      // Connect to gateway
      await this.gateway.connect(ccp, {
        wallet,
        identity: 'admin',
        discovery: { enabled: true, asLocalhost: true }
      });

      // Get network and contract
      this.network = await this.gateway.getNetwork('logistics-channel');
      this.contract = this.network.getContract('parcel-chaincode');
      this.isConnected = true;

      console.log('✅ Blockchain Service initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize Blockchain Service:', error);
      throw error;
    }
  }

  // Create a new parcel on blockchain
  async createParcel(parcelData: ParcelData): Promise<BlockchainResponse> {
    if (!this.isConnected || !this.contract) {
      throw new Error('Blockchain service not initialized');
    }

    try {
      console.log(`📦 Creating parcel on blockchain: ${parcelData.trackingId}`);

      const result = await this.contract.submitTransaction(
        'createParcel',
        parcelData.trackingId,
        parcelData.senderOrg,
        JSON.stringify(parcelData.recipientInfo),
        JSON.stringify(parcelData.parcelDetails),
        parcelData.slaDeadline
      );

      const parcel = JSON.parse(result.toString());
      
      return {
        success: true,
        data: parcel,
        txId: parcel.custodyChain[0]?.txId
      };
    } catch (error) {
      console.error('❌ Error creating parcel on blockchain:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Transfer custody of parcel
  async transferCustody(transfer: CustodyTransfer): Promise<BlockchainResponse> {
    if (!this.isConnected || !this.contract) {
      throw new Error('Blockchain service not initialized');
    }

    try {
      console.log(`🔄 Transferring custody: ${transfer.trackingId} -> ${transfer.newCustodian}`);

      const result = await this.contract.submitTransaction(
        'transferCustody',
        transfer.trackingId,
        transfer.newCustodian,
        transfer.newOrganization,
        transfer.location,
        transfer.action,
        transfer.proofData ? JSON.stringify(transfer.proofData) : ''
      );

      const parcel = JSON.parse(result.toString());
      const latestCustody = parcel.custodyChain[parcel.custodyChain.length - 1];
      
      return {
        success: true,
        data: parcel,
        txId: latestCustody?.txId
      };
    } catch (error) {
      console.error('❌ Error transferring custody:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Update parcel status
  async updateParcelStatus(
    trackingId: string, 
    newStatus: string, 
    location: string, 
    additionalData?: any
  ): Promise<BlockchainResponse> {
    if (!this.isConnected || !this.contract) {
      throw new Error('Blockchain service not initialized');
    }

    try {
      console.log(`📊 Updating parcel status: ${trackingId} -> ${newStatus}`);

      const result = await this.contract.submitTransaction(
        'updateParcelStatus',
        trackingId,
        newStatus,
        location,
        additionalData ? JSON.stringify(additionalData) : ''
      );

      const parcel = JSON.parse(result.toString());
      const latestRecord = parcel.custodyChain[parcel.custodyChain.length - 1];
      
      return {
        success: true,
        data: parcel,
        txId: latestRecord?.txId
      };
    } catch (error) {
      console.error('❌ Error updating parcel status:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Query parcel by tracking ID
  async queryParcel(trackingId: string): Promise<BlockchainResponse> {
    if (!this.isConnected || !this.contract) {
      throw new Error('Blockchain service not initialized');
    }

    try {
      const result = await this.contract.evaluateTransaction('queryParcel', trackingId);
      const parcel = JSON.parse(result.toString());
      
      return {
        success: true,
        data: parcel
      };
    } catch (error) {
      console.error('❌ Error querying parcel:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Get complete parcel history
  async getParcelHistory(trackingId: string): Promise<BlockchainResponse> {
    if (!this.isConnected || !this.contract) {
      throw new Error('Blockchain service not initialized');
    }

    try {
      const result = await this.contract.evaluateTransaction('getParcelHistory', trackingId);
      const history = JSON.parse(result.toString());
      
      return {
        success: true,
        data: history
      };
    } catch (error) {
      console.error('❌ Error getting parcel history:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Verify custody chain integrity
  async verifyCustodyChain(trackingId: string): Promise<BlockchainResponse> {
    if (!this.isConnected || !this.contract) {
      throw new Error('Blockchain service not initialized');
    }

    try {
      const result = await this.contract.evaluateTransaction('verifyCustodyChain', trackingId);
      const verification = JSON.parse(result.toString());
      
      return {
        success: true,
        data: verification
      };
    } catch (error) {
      console.error('❌ Error verifying custody chain:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Get compliance report
  async getComplianceReport(trackingId: string): Promise<BlockchainResponse> {
    if (!this.isConnected || !this.contract) {
      throw new Error('Blockchain service not initialized');
    }

    try {
      const result = await this.contract.evaluateTransaction('getComplianceReport', trackingId);
      const report = JSON.parse(result.toString());
      
      return {
        success: true,
        data: report
      };
    } catch (error) {
      console.error('❌ Error getting compliance report:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Query parcels by organization
  async queryParcelsByOrg(organization: string): Promise<BlockchainResponse> {
    if (!this.isConnected || !this.contract) {
      throw new Error('Blockchain service not initialized');
    }

    try {
      const result = await this.contract.evaluateTransaction('queryParcelsByOrg', organization);
      const parcels = JSON.parse(result.toString());
      
      return {
        success: true,
        data: parcels
      };
    } catch (error) {
      console.error('❌ Error querying parcels by org:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Query parcels by status
  async queryParcelsByStatus(status: string): Promise<BlockchainResponse> {
    if (!this.isConnected || !this.contract) {
      throw new Error('Blockchain service not initialized');
    }

    try {
      const result = await this.contract.evaluateTransaction('queryParcelsByStatus', status);
      const parcels = JSON.parse(result.toString());
      
      return {
        success: true,
        data: parcels
      };
    } catch (error) {
      console.error('❌ Error querying parcels by status:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Listen for blockchain events
  async startEventListener(): Promise<void> {
    if (!this.isConnected || !this.network) {
      throw new Error('Blockchain service not initialized');
    }

    try {
      console.log('👂 Starting blockchain event listener...');

      // Listen for ParcelCreated events
      await this.network.addBlockListener(
        'parcel-block-listener',
        (error, block) => {
          if (error) {
            console.error('Block listener error:', error);
            return;
          }

          console.log(`📦 New block received: ${block.header.number}`);
          
          // Process transactions in the block
          block.data.data.forEach((transaction: any, index: number) => {
            try {
              const payload = transaction.payload;
              if (payload && payload.data && payload.data.actions) {
                payload.data.actions.forEach((action: any) => {
                  if (action.payload && action.payload.chaincode_proposal_payload) {
                    const input = action.payload.chaincode_proposal_payload.input;
                    if (input && input.chaincode_spec && input.chaincode_spec.input) {
                      const args = input.chaincode_spec.input.args;
                      if (args && args.length > 0) {
                        const functionName = Buffer.from(args[0]).toString();
                        console.log(`📋 Transaction ${index}: ${functionName}`);
                      }
                    }
                  }
                });
              }
            } catch (err) {
              console.error('Error processing transaction:', err);
            }
          });
        },
        { filtered: false }
      );

      console.log('✅ Event listener started successfully');
    } catch (error) {
      console.error('❌ Error starting event listener:', error);
      throw error;
    }
  }

  // Disconnect from blockchain network
  async disconnect(): Promise<void> {
    try {
      if (this.gateway) {
        await this.gateway.disconnect();
        this.isConnected = false;
        console.log('🔌 Disconnected from blockchain network');
      }
    } catch (error) {
      console.error('❌ Error disconnecting from blockchain:', error);
    }
  }

  // Health check
  async healthCheck(): Promise<{ status: string; connected: boolean; error?: string }> {
    try {
      if (!this.isConnected || !this.contract) {
        return {
          status: 'unhealthy',
          connected: false,
          error: 'Not connected to blockchain network'
        };
      }

      // Try a simple query to test connection
      await this.contract.evaluateTransaction('queryParcelsByStatus', 'CREATED');
      
      return {
        status: 'healthy',
        connected: true
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        connected: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
}

// Singleton instance
export const blockchainService = new BlockchainService();