# Blockchain Service

The Blockchain Service provides immutable custody tracking and audit trails for the Thuranth platform using Hyperledger Fabric.

## Features

- **Custody Tracking**: Immutable parcel custody transfer recording
- **Decision Logging**: Consolidation decision audit trails
- **Trust Score Management**: Partner reputation tracking
- **Local Backup**: Resilient operation with offline capability
- **Retry Mechanisms**: Automatic retry with exponential backoff
- **External Audit APIs**: Compliance and verification endpoints

## Architecture

### Components

1. **Hyperledger Fabric Network**
   - Permissioned blockchain network
   - Certificate authorities for member organizations
   - Channels for different data sensitivity levels
   - Smart contracts (chaincode) for business logic

2. **Smart Contracts**
   - `CustodyContract`: Parcel custody transfer tracking
   - `DecisionContract`: Consolidation decision logging
   - `TrustContract`: Trust score and evidence management

3. **Integration Service**
   - Node.js/NestJS service for blockchain interaction
   - Local backup and retry mechanisms
   - RESTful APIs for external integration
   - Error handling and resilience

### Services

- **FabricService**: Core blockchain connectivity and transaction management
- **CustodyService**: Custody tracking operations with backup/retry
- **BackupService**: Local storage for offline resilience
- **RetryService**: Configurable retry logic with circuit breaker

## Setup

### Prerequisites

- Docker and Docker Compose
- Node.js 16+
- Hyperledger Fabric binaries (optional for development)

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the Hyperledger Fabric network:
```bash
cd network/scripts
./network.sh up
```

3. Create channel and deploy chaincode:
```bash
./network.sh channel
./network.sh chaincode
```

4. Start the integration service:
```bash
npm run dev
```

## API Endpoints

### Custody Tracking

- `POST /custody/transfer` - Record custody transfer
- `GET /custody/transfer/:transferId` - Get custody transfer
- `GET /custody/parcel/:parcelId/history` - Get parcel custody history
- `GET /custody/parcel/:parcelId/current-holder` - Get current custody holder
- `GET /custody/parcel/:parcelId/verify` - Verify custody chain integrity
- `GET /custody/entity/:entityId/transfers` - Query transfers by entity
- `GET /custody/statistics` - Get custody statistics
- `POST /custody/sync` - Sync pending transfers

### Decision Logging

- `POST /decisions` - Record consolidation decision
- `GET /decisions/:decisionId` - Get decision by ID

### Trust Management

- `POST /trust/score` - Record trust score update
- `GET /trust/partner/:partnerId/current` - Get current trust score

### Audit & Compliance

- `GET /audit/trail` - Get audit trail for compliance

## Configuration

Environment variables:

```env
PORT=3005
NODE_ENV=development

# Hyperledger Fabric Configuration
FABRIC_NETWORK_PATH=./network
FABRIC_WALLET_PATH=./wallet
FABRIC_CONNECTION_PROFILE=connection-org1.json
FABRIC_CHANNEL_NAME=custody-channel
FABRIC_CHAINCODE_NAME=custody-tracker
FABRIC_MSP_ID=Org1MSP
FABRIC_USER_ID=appUser

# Certificate Authority Configuration
FABRIC_CA_URL=https://localhost:7054
FABRIC_CA_NAME=ca-org1

# Logging
LOG_LEVEL=info
```

## Smart Contract Functions

### CustodyContract

- `recordCustodyTransfer(parcelId, fromEntity, toEntity, location, metadata)`
- `getCustodyTransfer(transferId)`
- `getParcelCustodyHistory(parcelId)`
- `getCurrentCustodyHolder(parcelId)`
- `verifyCustodyChain(parcelId)`
- `queryCustodyTransfersByEntity(entityId, role)`

### DecisionContract

- `recordConsolidationDecision(decisionId, parcelId, vehicleId, decision, constraintAnalysis, approver, metadata)`
- `getDecision(decisionId)`
- `getParcelDecisions(parcelId)`
- `getApproverDecisions(approver)`
- `getVehicleDecisions(vehicleId)`
- `queryDecisions(queryString)`
- `getDecisionStatistics(startDate, endDate)`
- `verifyDecisionIntegrity(decisionId)`

### TrustContract

- `recordTrustScore(partnerId, scoreData, evidence, calculatedBy)`
- `getTrustScore(scoreId)`
- `getCurrentTrustScore(partnerId)`
- `getPartnerTrustHistory(partnerId)`
- `recordPerformanceEvidence(partnerId, evidenceData)`
- `getPartnerEvidence(partnerId, evidenceType)`
- `queryTrustScores(queryString)`
- `getTrustScoreMethodology()`
- `verifyTrustScoreIntegrity(scoreId)`

## Error Handling

The service implements comprehensive error handling:

1. **Blockchain Unavailable**: Operations fall back to local backup storage
2. **Transaction Failures**: Automatic retry with exponential backoff
3. **Network Issues**: Circuit breaker pattern prevents cascade failures
4. **Data Integrity**: Cryptographic signatures verify data authenticity

## Backup and Recovery

- Local backup storage for all blockchain operations
- Automatic sync when blockchain becomes available
- Data integrity preservation during offline periods
- Configurable retention policies for backup cleanup

## Monitoring

- Comprehensive logging with structured format
- Health check endpoints for service monitoring
- Circuit breaker status monitoring
- Backup sync status and statistics

## Security

- Permissioned blockchain network with certificate-based authentication
- Cryptographic signatures for data integrity
- TLS encryption for all network communication
- Role-based access control through MSP identities

## Development

### Running Tests

```bash
npm test
```

### Building

```bash
npm run build
```

### Linting

```bash
npm run lint
```

## Production Deployment

1. Set up production Hyperledger Fabric network
2. Configure proper certificate authorities
3. Deploy chaincode to production channels
4. Set production environment variables
5. Configure monitoring and alerting
6. Set up backup and disaster recovery procedures

## Compliance

The blockchain service provides:

- Immutable audit trails for regulatory compliance
- Cryptographic proof of data integrity
- Complete transaction history with timestamps
- External audit APIs for third-party verification
- Tamper-evident logging for all operations