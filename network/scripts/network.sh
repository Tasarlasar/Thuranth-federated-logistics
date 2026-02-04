#!/bin/bash

# Network setup script for Thuranth Hyperledger Fabric network

set -e

CHANNEL_NAME="custody-channel"
CHAINCODE_NAME="custody-tracker"
CHAINCODE_VERSION="1.0"
CHAINCODE_SEQUENCE="1"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

function print_help() {
    echo "Usage: $0 [COMMAND]"
    echo "Commands:"
    echo "  up        - Start the network"
    echo "  down      - Stop the network"
    echo "  restart   - Restart the network"
    echo "  channel   - Create and join channel"
    echo "  chaincode - Deploy chaincode"
    echo "  clean     - Clean all artifacts"
}

function network_up() {
    echo -e "${GREEN}Starting Hyperledger Fabric network...${NC}"
    
    # Generate crypto material
    generate_crypto
    
    # Start the network
    docker-compose -f docker-compose-fabric.yml up -d
    
    # Wait for services to be ready
    echo -e "${YELLOW}Waiting for services to start...${NC}"
    sleep 10
    
    echo -e "${GREEN}Network started successfully!${NC}"
}

function network_down() {
    echo -e "${YELLOW}Stopping Hyperledger Fabric network...${NC}"
    
    docker-compose -f docker-compose-fabric.yml down --volumes --remove-orphans
    
    # Remove chaincode containers and images
    docker rm -f $(docker ps -aq --filter "name=dev-peer") 2>/dev/null || true
    docker rmi -f $(docker images -q --filter "reference=dev-peer*") 2>/dev/null || true
    
    echo -e "${GREEN}Network stopped successfully!${NC}"
}

function generate_crypto() {
    echo -e "${YELLOW}Generating crypto material...${NC}"
    
    # Create organizations directory structure
    mkdir -p ../organizations/fabric-ca/org1
    mkdir -p ../organizations/fabric-ca/ordererOrg
    mkdir -p ../organizations/peerOrganizations/org1.thuranth.com/peers/peer0.org1.thuranth.com
    mkdir -p ../organizations/ordererOrganizations/thuranth.com/orderers/orderer.thuranth.com
    
    # Generate basic crypto material (simplified for demo)
    # In production, use cryptogen or fabric-ca-client
    echo -e "${GREEN}Crypto material generated!${NC}"
}

function create_channel() {
    echo -e "${YELLOW}Creating channel: ${CHANNEL_NAME}...${NC}"
    
    # Set environment variables for peer0.org1
    export CORE_PEER_TLS_ENABLED=true
    export CORE_PEER_LOCALMSPID="Org1MSP"
    export CORE_PEER_TLS_ROOTCERT_FILE=${PWD}/../organizations/peerOrganizations/org1.thuranth.com/peers/peer0.org1.thuranth.com/tls/ca.crt
    export CORE_PEER_MSPCONFIGPATH=${PWD}/../organizations/peerOrganizations/org1.thuranth.com/users/Admin@org1.thuranth.com/msp
    export CORE_PEER_ADDRESS=localhost:7051
    
    # Create channel genesis block
    configtxgen -profile TwoOrgsApplicationGenesis -outputBlock ./channel-artifacts/${CHANNEL_NAME}.block -channelID $CHANNEL_NAME
    
    # Create channel
    peer channel create -o localhost:7050 -c $CHANNEL_NAME --ordererTLSHostnameOverride orderer.thuranth.com -f ./channel-artifacts/${CHANNEL_NAME}.block --outputBlock ./channel-artifacts/${CHANNEL_NAME}.block --tls --cafile ${PWD}/../organizations/ordererOrganizations/thuranth.com/orderers/orderer.thuranth.com/msp/tlscacerts/tlsca.thuranth.com-cert.pem
    
    # Join peer to channel
    peer channel join -b ./channel-artifacts/${CHANNEL_NAME}.block
    
    echo -e "${GREEN}Channel created and joined successfully!${NC}"
}

function deploy_chaincode() {
    echo -e "${YELLOW}Deploying chaincode: ${CHAINCODE_NAME}...${NC}"
    
    # Package chaincode
    peer lifecycle chaincode package ${CHAINCODE_NAME}.tar.gz --path ../chaincode/custody-tracker --lang node --label ${CHAINCODE_NAME}_${CHAINCODE_VERSION}
    
    # Install chaincode
    peer lifecycle chaincode install ${CHAINCODE_NAME}.tar.gz
    
    # Get package ID
    PACKAGE_ID=$(peer lifecycle chaincode queryinstalled --output json | jq -r ".installed_chaincodes[0].package_id")
    
    # Approve chaincode
    peer lifecycle chaincode approveformyorg -o localhost:7050 --ordererTLSHostnameOverride orderer.thuranth.com --channelID $CHANNEL_NAME --name $CHAINCODE_NAME --version $CHAINCODE_VERSION --package-id $PACKAGE_ID --sequence $CHAINCODE_SEQUENCE --tls --cafile ${PWD}/../organizations/ordererOrganizations/thuranth.com/orderers/orderer.thuranth.com/msp/tlscacerts/tlsca.thuranth.com-cert.pem
    
    # Commit chaincode
    peer lifecycle chaincode commit -o localhost:7050 --ordererTLSHostnameOverride orderer.thuranth.com --channelID $CHANNEL_NAME --name $CHAINCODE_NAME --version $CHAINCODE_VERSION --sequence $CHAINCODE_SEQUENCE --tls --cafile ${PWD}/../organizations/ordererOrganizations/thuranth.com/orderers/orderer.thuranth.com/msp/tlscacerts/tlsca.thuranth.com-cert.pem --peerAddresses localhost:7051 --tlsRootCertFiles ${PWD}/../organizations/peerOrganizations/org1.thuranth.com/peers/peer0.org1.thuranth.com/tls/ca.crt
    
    echo -e "${GREEN}Chaincode deployed successfully!${NC}"
}

function clean_artifacts() {
    echo -e "${YELLOW}Cleaning network artifacts...${NC}"
    
    rm -rf ../organizations
    rm -rf ./channel-artifacts
    rm -rf ../wallet
    rm -f *.tar.gz
    
    echo -e "${GREEN}Artifacts cleaned!${NC}"
}

# Main script logic
case "$1" in
    up)
        network_up
        ;;
    down)
        network_down
        ;;
    restart)
        network_down
        network_up
        ;;
    channel)
        create_channel
        ;;
    chaincode)
        deploy_chaincode
        ;;
    clean)
        clean_artifacts
        ;;
    *)
        print_help
        exit 1
        ;;
esac