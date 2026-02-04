import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { blockchainController } from './controllers/blockchain-controller';
import { blockchainService } from './blockchain-service';

const app = express();
const PORT = process.env.PORT || 3007;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Health check endpoint
app.get('/health', blockchainController.healthCheck.bind(blockchainController));

// Blockchain API routes
const router = express.Router();

// Parcel management
router.post('/parcels', blockchainController.createParcel.bind(blockchainController));
router.get('/parcels/:trackingId', blockchainController.queryParcel.bind(blockchainController));
router.get('/parcels/:trackingId/history', blockchainController.getParcelHistory.bind(blockchainController));
router.get('/parcels/:trackingId/verify', blockchainController.verifyCustodyChain.bind(blockchainController));
router.get('/parcels/:trackingId/compliance', blockchainController.getComplianceReport.bind(blockchainController));

// Custody management
router.post('/custody/transfer', blockchainController.transferCustody.bind(blockchainController));
router.post('/status/update', blockchainController.updateStatus.bind(blockchainController));

// Query endpoints
router.get('/organization/:organization/parcels', blockchainController.queryParcelsByOrg.bind(blockchainController));
router.get('/status/:status/parcels', blockchainController.queryParcelsByStatus.bind(blockchainController));

// Mount router
app.use('/api/blockchain', router);

// Error handling middleware
app.use((error: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', error);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    path: req.originalUrl
  });
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('🛑 SIGTERM received, shutting down gracefully...');
  await blockchainService.disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('🛑 SIGINT received, shutting down gracefully...');
  await blockchainService.disconnect();
  process.exit(0);
});

// Start server
async function startServer() {
  try {
    console.log('🚀 Starting Thuranth Blockchain Service...');
    
    // Initialize blockchain service
    await blockchainService.initialize();
    
    // Start event listener
    await blockchainService.startEventListener();
    
    // Start HTTP server
    app.listen(PORT, () => {
      console.log('🎉 BLOCKCHAIN SERVICE RUNNING SUCCESSFULLY!');
      console.log('=' .repeat(60));
      console.log(`🌐 Server: http://localhost:${PORT}`);
      console.log(`🔗 Blockchain: Connected to Hyperledger Fabric`);
      console.log('');
      console.log('📊 API Endpoints:');
      console.log(`   Health Check: http://localhost:${PORT}/health`);
      console.log(`   Create Parcel: POST http://localhost:${PORT}/api/blockchain/parcels`);
      console.log(`   Query Parcel: GET http://localhost:${PORT}/api/blockchain/parcels/:trackingId`);
      console.log(`   Transfer Custody: POST http://localhost:${PORT}/api/blockchain/custody/transfer`);
      console.log(`   Update Status: POST http://localhost:${PORT}/api/blockchain/status/update`);
      console.log(`   Parcel History: GET http://localhost:${PORT}/api/blockchain/parcels/:trackingId/history`);
      console.log(`   Verify Chain: GET http://localhost:${PORT}/api/blockchain/parcels/:trackingId/verify`);
      console.log(`   Compliance Report: GET http://localhost:${PORT}/api/blockchain/parcels/:trackingId/compliance`);
      console.log('');
      console.log('🔧 Features:');
      console.log('   ✅ Immutable Parcel Tracking');
      console.log('   ✅ Custody Chain Management');
      console.log('   ✅ Cryptographic Proof Verification');
      console.log('   ✅ Compliance Reporting');
      console.log('   ✅ Real-time Event Listening');
      console.log('   ✅ Multi-Organization Support');
      console.log('');
      console.log('🔧 System Status: Blockchain service operational');
      console.log('=' .repeat(60));
    });
    
  } catch (error) {
    console.error('❌ Failed to start blockchain service:', error);
    process.exit(1);
  }
}

// Start the server
startServer().catch(console.error);