#!/bin/bash

# Thuranth Hyperledger Fabric Network Startup Script
# This script sets up a development blockchain network

set -e

echo "🚀 Starting Thuranth Blockchain Network..."

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker first."
    exit 1
fi

# Create network directory structure
mkdir -p crypto-config
mkdir -p channel-artifacts
mkdir -p chaincode

# Generate crypto material
echo "🔐 Generating crypto material..."
cryptogen generate --config=./crypto-config.yaml --output="crypto-config"

# Generate genesis block
echo "📦 Generating genesis block..."
configtxgen -profile ThurantOrdererGenesis -channelID system-channel -outputBlock ./channel-artifacts/genesis.block

# Generate channel configuration transaction
echo "🔗 Generating channel configuration..."
configtxgen -profile ThurantChannel -outputCreateChannelTx ./channel-artifacts/channel.tx -channelID logistics-channel

# Generate anchor peer transactions
echo "⚓ Generating anchor peer transactions..."
configtxgen -profile ThurantChannel -outputAnchorPeersUpdate ./channel-artifacts/ThurantMSPanchors.tx -channelID logistics-channel -asOrg ThurantMSP

# Start the network
echo "🌐 Starting Docker containers..."
docker-compose -f docker-compose-fabric.yml up -d

# Wait for containers to start
echo "⏳ Waiting for containers to start..."
sleep 10

# Create channel
echo "🔗 Creating channel..."
docker exec cli peer channel create -o orderer.thuranth.com:7050 -c logistics-channel -f ./channel-artifacts/channel.tx --tls --cafile /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/thuranth.com/orderers/orderer.thuranth.com/msp/tlscacerts/tlsca.thuranth.com-cert.pem

# Join peers to channel
echo "🤝 Joining peers to channel..."
docker exec cli peer channel join -b logistics-channel.block

# Update anchor peers
echo "⚓ Updating anchor peers..."
docker exec cli peer channel update -o orderer.thuranth.com:7050 -c logistics-channel -f ./channel-artifacts/ThurantMSPanchors.tx --tls --cafile /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/thuranth.com/orderers/orderer.thuranth.com/msp/tlscacerts/tlsca.thuranth.com-cert.pem

# Install chaincode
echo "📋 Installing chaincode..."
docker exec cli peer chaincode install -n parcel-chaincode -v 1.0 -p github.com/chaincode/parcel-chaincode/

# Instantiate chaincode
echo "🚀 Instantiating chaincode..."
docker exec cli peer chaincode instantiate -o orderer.thuranth.com:7050 --tls --cafile /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/thuranth.com/orderers/orderer.thuranth.com/msp/tlscacerts/tlsca.thuranth.com-cert.pem -C logistics-channel -n parcel-chaincode -v 1.0 -c '{"Args":["init"]}' -P "AND ('ThurantMSP.peer')"

# Wait for chaincode to be ready
echo "⏳ Waiting for chaincode to be ready..."
sleep 15

# Initialize ledger
echo "📚 Initializing ledger..."
docker exec cli peer chaincode invoke -o orderer.thuranth.com:7050 --tls --cafile /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/thuranth.com/orderers/orderer.thuranth.com/msp/tlscacerts/tlsca.thuranth.com-cert.pem -C logistics-channel -n parcel-chaincode -c '{"Args":["initLedger"]}'

echo "✅ Thuranth Blockchain Network started successfully!"
echo ""
echo "🔧 Network Information:"
echo "   Channel: logistics-channel"
echo "   Chaincode: parcel-chaincode v1.0"
echo "   Orderer: orderer.thuranth.com:7050"
echo "   Peer: peer0.org1.thuranth.com:7051"
echo ""
echo "📊 You can now start the blockchain service:"
echo "   cd services/blockchain-service && npm run dev"
echo ""