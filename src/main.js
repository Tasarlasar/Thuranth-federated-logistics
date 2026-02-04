const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3007;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Mock blockchain service for development
// In production, this would connect to actual Hyperledger Fabric network

let mockBlockchainData = {};
let transactionCounter = 1000;

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    service: 'blockchain-service',
    status: 'healthy',
    connected: true,
    timestamp: new Date().toISOString(),
    mode: 'development-mock'
  });
});

// Create parcel on blockchain
app.post('/api/blockchain/parcels', (req, res) => {
  try {
    const { trackingId, senderOrg, recipientInfo, parcelDetails, slaDeadline } = req.body;
    
    if (!trackingId || !senderOrg || !recipientInfo || !slaDeadline) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameters'
      });
    }

    const txId = `tx_${transactionCounter++}`;
    const timestamp = new Date().toISOString();
    
    const parcel = {
      docType: 'parcel',
      trackingId,
      senderOrg,
      recipientInfo,
      parcelDetails,
      slaDeadline,
      status: 'CREATED',
      createdAt: timestamp,
      custodyChain: [{
        organization: senderOrg,
        custodian: 'warehouse-001',
        timestamp,
        action: 'CREATED',
        location: 'Thuranth Warehouse',
        proofHash: generateProofHash('CREATED', 'warehouse-001'),
        txId
      }]
    };

    mockBlockchainData[trackingId] = parcel;

    console.log(`✅ Parcel ${trackingId} created on blockchain (mock)`);
    console.log(`   Transaction ID: ${txId}`);

    res.status(201).json({
      success: true,
      message: 'Parcel created successfully on blockchain',
      data: parcel,
      txId
    });
  } catch (error) {
    console.error('Error creating parcel:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create parcel on blockchain'
    });
  }
});

// Transfer custody
app.post('/api/blockchain/custody/transfer', (req, res) => {
  try {
    const { trackingId, newCustodian, newOrganization, location, action, proofData } = req.body;
    
    if (!trackingId || !newCustodian || !newOrganization || !location || !action) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameters'
      });
    }

    const parcel = mockBlockchainData[trackingId];
    if (!parcel) {
      return res.status(404).json({
        success: false,
        error: 'Parcel not found on blockchain'
      });
    }

    const txId = `tx_${transactionCounter++}`;
    const timestamp = new Date().toISOString();

    const custodyRecord = {
      organization: newOrganization,
      custodian: newCustodian,
      timestamp,
      action,
      location,
      proofHash: generateProofHash(action, newCustodian),
      proofData,
      txId
    };

    parcel.custodyChain.push(custodyRecord);
    
    // Update status based on action
    switch (action) {
      case 'ASSIGNED_TO_DRIVER':
        parcel.status = 'ASSIGNED';
        break;
      case 'PICKED_UP':
        parcel.status = 'IN_TRANSIT';
        break;
      case 'DELIVERED':
        parcel.status = 'DELIVERED';
        parcel.deliveredAt = timestamp;
        break;
      default:
        parcel.status = action;
    }

    parcel.lastUpdated = timestamp;

    console.log(`✅ Custody transferred: ${trackingId} -> ${newCustodian}`);
    console.log(`   Transaction ID: ${txId}`);

    res.json({
      success: true,
      message: 'Custody transferred successfully',
      data: parcel,
      txId
    });
  } catch (error) {
    console.error('Error transferring custody:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to transfer custody'
    });
  }
});

// Update parcel status
app.post('/api/blockchain/status/update', (req, res) => {
  try {
    const { trackingId, newStatus, location, additionalData } = req.body;
    
    if (!trackingId || !newStatus || !location) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameters'
      });
    }

    const parcel = mockBlockchainData[trackingId];
    if (!parcel) {
      return res.status(404).json({
        success: false,
        error: 'Parcel not found on blockchain'
      });
    }

    const txId = `tx_${transactionCounter++}`;
    const timestamp = new Date().toISOString();

    const statusRecord = {
      organization: 'ThurantHQ',
      custodian: 'system',
      timestamp,
      action: `STATUS_UPDATE_${newStatus}`,
      location,
      proofHash: generateProofHash(`STATUS_UPDATE_${newStatus}`, 'system'),
      additionalData,
      txId
    };

    parcel.custodyChain.push(statusRecord);
    parcel.status = newStatus;
    parcel.lastUpdated = timestamp;

    console.log(`✅ Status updated: ${trackingId} -> ${newStatus}`);
    console.log(`   Transaction ID: ${txId}`);

    res.json({
      success: true,
      message: 'Status updated successfully',
      data: parcel,
      txId
    });
  } catch (error) {
    console.error('Error updating status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update status'
    });
  }
});

// Query parcel
app.get('/api/blockchain/parcels/:trackingId', (req, res) => {
  try {
    const { trackingId } = req.params;
    const parcel = mockBlockchainData[trackingId];
    
    if (!parcel) {
      return res.status(404).json({
        success: false,
        error: 'Parcel not found on blockchain'
      });
    }

    res.json({
      success: true,
      data: parcel
    });
  } catch (error) {
    console.error('Error querying parcel:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to query parcel'
    });
  }
});

// Get parcel history
app.get('/api/blockchain/parcels/:trackingId/history', (req, res) => {
  try {
    const { trackingId } = req.params;
    const parcel = mockBlockchainData[trackingId];
    
    if (!parcel) {
      return res.status(404).json({
        success: false,
        error: 'Parcel not found on blockchain'
      });
    }

    // Mock history format
    const history = parcel.custodyChain.map((record, index) => ({
      txId: record.txId,
      timestamp: record.timestamp,
      isDelete: false,
      value: {
        ...parcel,
        status: index === 0 ? 'CREATED' : record.action
      }
    }));

    res.json({
      success: true,
      data: history
    });
  } catch (error) {
    console.error('Error getting parcel history:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get parcel history'
    });
  }
});

// Verify custody chain
app.get('/api/blockchain/parcels/:trackingId/verify', (req, res) => {
  try {
    const { trackingId } = req.params;
    const parcel = mockBlockchainData[trackingId];
    
    if (!parcel) {
      return res.status(404).json({
        success: false,
        error: 'Parcel not found on blockchain'
      });
    }

    const validationResults = parcel.custodyChain.map((record, index) => {
      const expectedHash = generateProofHash(record.action, record.custodian);
      const isValid = record.proofHash === expectedHash;
      
      return {
        index,
        action: record.action,
        custodian: record.custodian,
        timestamp: record.timestamp,
        isValid,
        expectedHash,
        actualHash: record.proofHash
      };
    });

    const isValid = validationResults.every(r => r.isValid);

    res.json({
      success: true,
      data: {
        trackingId,
        isValid,
        totalRecords: parcel.custodyChain.length,
        validationResults
      }
    });
  } catch (error) {
    console.error('Error verifying custody chain:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to verify custody chain'
    });
  }
});

// Get compliance report
app.get('/api/blockchain/parcels/:trackingId/compliance', (req, res) => {
  try {
    const { trackingId } = req.params;
    const parcel = mockBlockchainData[trackingId];
    
    if (!parcel) {
      return res.status(404).json({
        success: false,
        error: 'Parcel not found on blockchain'
      });
    }

    const now = new Date();
    const slaDeadline = new Date(parcel.slaDeadline);
    const isOnTime = parcel.status === 'DELIVERED' ? 
      new Date(parcel.deliveredAt) <= slaDeadline : 
      now <= slaDeadline;

    const totalTransitTime = parcel.deliveredAt ? 
      new Date(parcel.deliveredAt) - new Date(parcel.createdAt) : 
      now - new Date(parcel.createdAt);

    const complianceScore = calculateComplianceScore(parcel, isOnTime);

    res.json({
      success: true,
      data: {
        trackingId,
        currentStatus: parcel.status,
        slaDeadline: parcel.slaDeadline,
        isOnTime,
        custodyTransfers: parcel.custodyChain.length,
        organizations: [...new Set(parcel.custodyChain.map(c => c.organization))],
        totalTransitTime,
        complianceScore
      }
    });
  } catch (error) {
    console.error('Error getting compliance report:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get compliance report'
    });
  }
});

// Helper functions
function generateProofHash(action, custodian, additionalData = '') {
  const crypto = require('crypto');
  const data = `${action}:${custodian}:${additionalData}:${Date.now()}`;
  return crypto.createHash('sha256').update(data).digest('hex');
}

function calculateComplianceScore(parcel, isOnTime) {
  let score = 100;
  
  if (!isOnTime) {
    score -= 30; // Major penalty for late delivery
  }
  
  // Deduct points for excessive custody transfers
  const excessiveTransfers = Math.max(0, parcel.custodyChain.length - 5);
  score -= excessiveTransfers * 5;
  
  return Math.max(0, Math.round(score));
}

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    path: req.originalUrl
  });
});

// Start server
app.listen(PORT, () => {
  console.log('🎉 BLOCKCHAIN SERVICE RUNNING SUCCESSFULLY!');
  console.log('=' .repeat(60));
  console.log(`🌐 Server: http://localhost:${PORT}`);
  console.log(`🔗 Blockchain: Mock Development Mode`);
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
  console.log('   ✅ Mock Blockchain Implementation');
  console.log('   ✅ Custody Chain Management');
  console.log('   ✅ Cryptographic Proof Verification');
  console.log('   ✅ Compliance Reporting');
  console.log('   ✅ REST API Integration');
  console.log('');
  console.log('⚠️  Note: Running in development mode with mock blockchain');
  console.log('   For production, deploy actual Hyperledger Fabric network');
  console.log('🔧 System Status: Mock blockchain service operational');
  console.log('=' .repeat(60));
});