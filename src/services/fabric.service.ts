import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Gateway, Network, Contract, Wallet, Wallets } from 'fabric-network';
import { FabricCAServices } from 'fabric-ca-client';
import * as fs from 'fs';
import * as path from 'path';

export interface FabricConfig {
  networkPath: string;
  walletPath: string;
  connectionProfile: string;
  channelName: string;
  chaincodeName: string;
  mspId: string;
  userId: string;
  caUrl: string;
  caName: string;
}

@Injectable()
export class FabricService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(FabricService.name);
  private gateway: Gateway;
  private network: Network;
  private wallet: Wallet;
  private config: FabricConfig;

  constructor(private configService: ConfigService) {
    this.config = {
      networkPath: this.configService.get<string>('FABRIC_NETWORK_PATH', './network'),
      walletPath: this.configService.get<string>('FABRIC_WALLET_PATH', './wallet'),
      connectionProfile: this.configService.get<string>('FABRIC_CONNECTION_PROFILE', 'connection-org1.json'),
      channelName: this.configService.get<string>('FABRIC_CHANNEL_NAME', 'custody-channel'),
      chaincodeName: this.configService.get<string>('FABRIC_CHAINCODE_NAME', 'custody-tracker'),
      mspId: this.configService.get<string>('FABRIC_MSP_ID', 'Org1MSP'),
      userId: this.configService.get<string>('FABRIC_USER_ID', 'appUser'),
      caUrl: this.configService.get<string>('FABRIC_CA_URL', 'https://localhost:7054'),
      caName: this.configService.get<string>('FABRIC_CA_NAME', 'ca-org1'),
    };
  }

  async onModuleInit() {
    try {
      await this.initializeFabricConnection();
      this.logger.log('Fabric service initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize Fabric service:', error);
      throw error;
    }
  }

  async onModuleDestroy() {
    try {
      if (this.gateway) {
        this.gateway.disconnect();
        this.logger.log('Fabric gateway disconnected');
      }
    } catch (error) {
      this.logger.error('Error disconnecting from Fabric gateway:', error);
    }
  }

  private async initializeFabricConnection(): Promise<void> {
    // Initialize wallet
    this.wallet = await Wallets.newFileSystemWallet(this.config.walletPath);

    // Check if user exists in wallet
    const userExists = await this.wallet.get(this.config.userId);
    if (!userExists) {
      await this.enrollUser();
    }

    // Load connection profile
    const connectionProfilePath = path.resolve(this.config.networkPath, this.config.connectionProfile);
    const connectionProfile = JSON.parse(fs.readFileSync(connectionProfilePath, 'utf8'));

    // Create gateway
    this.gateway = new Gateway();
    await this.gateway.connect(connectionProfile, {
      wallet: this.wallet,
      identity: this.config.userId,
      discovery: { enabled: true, asLocalhost: true },
    });

    // Get network and contracts
    this.network = await this.gateway.getNetwork(this.config.channelName);
  }

  private async enrollUser(): Promise<void> {
    try {
      // Create CA client
      const ca = new FabricCAServices(this.config.caUrl);

      // Check if admin user exists
      const adminExists = await this.wallet.get('admin');
      if (!adminExists) {
        // Enroll admin user first
        const enrollment = await ca.enroll({
          enrollmentID: 'admin',
          enrollmentSecret: 'adminpw',
        });

        const x509Identity = {
          credentials: {
            certificate: enrollment.certificate,
            privateKey: enrollment.key.toBytes(),
          },
          mspId: this.config.mspId,
          type: 'X.509',
        };

        await this.wallet.put('admin', x509Identity);
        this.logger.log('Admin user enrolled successfully');
      }

      // Register and enroll application user
      const adminIdentity = await this.wallet.get('admin');
      const provider = this.wallet.getProviderRegistry().getProvider(adminIdentity.type);
      const adminUser = await provider.getUserContext(adminIdentity, 'admin');

      const secret = await ca.register({
        affiliation: 'org1.department1',
        enrollmentID: this.config.userId,
        role: 'client',
      }, adminUser);

      const enrollment = await ca.enroll({
        enrollmentID: this.config.userId,
        enrollmentSecret: secret,
      });

      const x509Identity = {
        credentials: {
          certificate: enrollment.certificate,
          privateKey: enrollment.key.toBytes(),
        },
        mspId: this.config.mspId,
        type: 'X.509',
      };

      await this.wallet.put(this.config.userId, x509Identity);
      this.logger.log(`Application user ${this.config.userId} enrolled successfully`);
    } catch (error) {
      this.logger.error('Failed to enroll user:', error);
      throw error;
    }
  }

  /**
   * Get a specific contract
   */
  getContract(contractName: string): Contract {
    if (!this.network) {
      throw new Error('Network not initialized');
    }
    return this.network.getContract(this.config.chaincodeName, contractName);
  }

  /**
   * Submit a transaction to the blockchain
   */
  async submitTransaction(contractName: string, functionName: string, ...args: string[]): Promise<Buffer> {
    try {
      const contract = this.getContract(contractName);
      const result = await contract.submitTransaction(functionName, ...args);
      this.logger.debug(`Transaction ${functionName} submitted successfully`);
      return result;
    } catch (error) {
      this.logger.error(`Failed to submit transaction ${functionName}:`, error);
      throw error;
    }
  }

  /**
   * Evaluate a transaction (query) on the blockchain
   */
  async evaluateTransaction(contractName: string, functionName: string, ...args: string[]): Promise<Buffer> {
    try {
      const contract = this.getContract(contractName);
      const result = await contract.evaluateTransaction(functionName, ...args);
      this.logger.debug(`Transaction ${functionName} evaluated successfully`);
      return result;
    } catch (error) {
      this.logger.error(`Failed to evaluate transaction ${functionName}:`, error);
      throw error;
    }
  }

  /**
   * Listen for blockchain events
   */
  async addContractListener(contractName: string, eventName: string, callback: (event: any) => void): Promise<void> {
    try {
      const contract = this.getContract(contractName);
      await contract.addContractListener(eventName, callback);
      this.logger.log(`Event listener added for ${eventName}`);
    } catch (error) {
      this.logger.error(`Failed to add event listener for ${eventName}:`, error);
      throw error;
    }
  }

  /**
   * Remove contract event listener
   */
  async removeContractListener(contractName: string, eventName: string): Promise<void> {
    try {
      const contract = this.getContract(contractName);
      contract.removeContractListener(eventName);
      this.logger.log(`Event listener removed for ${eventName}`);
    } catch (error) {
      this.logger.error(`Failed to remove event listener for ${eventName}:`, error);
      throw error;
    }
  }

  /**
   * Check if the blockchain network is available
   */
  async isNetworkAvailable(): Promise<boolean> {
    try {
      if (!this.network) {
        return false;
      }
      // Try a simple query to test connectivity
      const contract = this.getContract('CustodyContract');
      await contract.evaluateTransaction('getTrustScoreMethodology');
      return true;
    } catch (error) {
      this.logger.warn('Blockchain network is not available:', error.message);
      return false;
    }
  }

  /**
   * Get network information
   */
  getNetworkInfo(): any {
    return {
      channelName: this.config.channelName,
      chaincodeName: this.config.chaincodeName,
      mspId: this.config.mspId,
      userId: this.config.userId,
      isConnected: !!this.gateway && !!this.network,
    };
  }

  /**
   * Reconnect to the network
   */
  async reconnect(): Promise<void> {
    try {
      if (this.gateway) {
        this.gateway.disconnect();
      }
      await this.initializeFabricConnection();
      this.logger.log('Reconnected to Fabric network');
    } catch (error) {
      this.logger.error('Failed to reconnect to Fabric network:', error);
      throw error;
    }
  }
}