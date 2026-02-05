# 🚛 Thuranth Platform - Intelligent Last-Mile Logistics

> **Enterprise-grade B2B SaaS platform for last-mile logistics optimization with AI-powered driver selection and blockchain-verified audit trails.**

[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18-blue.svg)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5+-blue.svg)](https://www.typescriptlang.org/)
[![Blockchain](https://img.shields.io/badge/Blockchain-Hyperledger%20Fabric-orange.svg)](https://hyperledger.org/use/fabric)

## 🎯 **What is Thuranth?**

Thuranth is a comprehensive logistics platform that revolutionizes last-mile delivery through:

- **🤖 AI-Powered Driver Selection**: Multi-factor algorithm with 5 weighted scoring criteria
- **🔗 Blockchain Verification**: Immutable audit trails with cryptographic proof
- **📱 Real-time Mobile Interface**: Driver notifications with algorithm transparency
- **📊 Intelligent Dashboard**: Warehouse management and decision analytics
- **🛡️ Privacy-Compliant**: TRD-compliant data handling and progressive disclosure

---

## 🚀 **Quick Start for Team Members**

### **Prerequisites**
```bash
# Required software
Node.js 18+
npm or yarn
Git
```

### **1. Clone & Setup**
```bash
git clone <your-repo-url>
cd thuranth-platform
npm install
```

### **2. Environment Setup**
```bash
# Copy environment files
cp .env.example .env
cp apps/dispatcher-web/.env.example apps/dispatcher-web/.env

# Edit .env files with your configuration
```

### **3. Start Development**
```bash
# Terminal 1: Main API Server
node thuranth-server.js

# Terminal 2: React Frontend
cd apps/dispatcher-web && npm run dev

# Terminal 3: Mobile Driver App
node mobile-server.js

# Terminal 4: Blockchain Service
cd services/blockchain-service && node src/main.js
```

### **4. Access Applications**
- **Dispatcher Dashboard**: http://localhost:3000 (React Frontend)
- **Driver Mobile App**: http://localhost:19006 (Mobile Interface)
- **API Server**: http://localhost:3001 (API Documentation & Endpoints)
- **Blockchain Service**: http://localhost:3007 (Blockchain Operations)

**Important**: Each port serves a specific purpose:
- **Port 3000**: React-based dispatcher dashboard with full UI
- **Port 3001**: API-only server (no UI, just JSON endpoints)
- **Port 19006**: Mobile driver interface
- **Port 3007**: Blockchain service endpoints

---

## 🏗️ **System Architecture**

### **Core Components**

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React Web     │    │   Mobile App    │    │  API Gateway    │
│   Dashboard     │    │   (Driver)      │    │   (Node.js)     │
│  (Port 3000)    │    │  (Port 19006)   │    │  (Port 3001)    │
│   [FULL UI]     │    │   [MOBILE UI]   │    │  [API ONLY]     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 │
         ┌───────────────────────┼───────────────────────┐
         │                       │                       │
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   ML Algorithm  │    │   Blockchain    │    │    Database     │
│   (Driver       │    │   Service       │    │   (Supabase)    │
│   Selection)    │    │  (Port 3007)    │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

**Clean Architecture Separation:**
- **Port 3000**: Complete React UI with routing, components, and user interface
- **Port 3001**: Pure API server with JSON endpoints only (no HTML/UI)
- **Port 19006**: Mobile-optimized driver interface
- **Port 3007**: Blockchain service for custody verification

### **Key Features**

#### **🤖 Multi-Factor Driver Selection Algorithm**
- **Algorithm Type**: Multi-Criteria Decision Analysis (MCDA) with Weighted Sum Model (WSM)
- **Factors**: Distance (30%), Capacity (20%), Trust (20%), Zone Familiarity (15%), SLA (15%)
- **Performance**: <100ms response time, handles 1000+ drivers
- **Learning**: Dynamic trust scores and zone familiarity updates

#### **🔗 Blockchain Integration**
- **Technology**: Hyperledger Fabric with custom chaincode
- **Features**: Immutable custody chain, cryptographic verification, compliance reporting
- **Security**: SHA-256 hashing, tamper-evident records
- **Development**: Mock service for development, production-ready network scripts

---

## 📁 **Project Structure**

```
thuranth-platform/
├── 📱 apps/
│   ├── dispatcher-web/          # React dashboard (TypeScript)
│   └── driver-mobile/           # React Native app (future)
├── 📦 packages/
│   ├── database/                # Database entities & repositories
│   ├── shared-types/            # TypeScript type definitions
│   ├── shared-utils/            # Utility functions
│   ├── supabase-client/         # Database client
│   └── workflow-engine/         # Business logic workflows
├── 🔧 services/
│   ├── api-gateway/             # Main API service
│   ├── blockchain-service/      # Blockchain integration
│   ├── decision-engine/         # ML algorithm service
│   ├── notification-service/    # Real-time notifications
│   └── trust-score-engine/      # Trust calculation service
├── 🗄️ Database Files/
│   ├── supabase-driver-algorithm-schema.sql  # Production DB schema
│   ├── create-tables.js         # Development DB setup
│   └── create-sample-data.js    # Sample data generation
├── 🚀 Server Files/
│   ├── thuranth-server.js       # Main application server
│   ├── mobile-server.js         # Mobile app server
│   └── demo-server.js           # Demo/testing server
└── 📚 Documentation/
    ├── DRIVER_ALGORITHM_BLOCKCHAIN_SETUP.md
    ├── SUPABASE_SETUP_INSTRUCTIONS.md
    └── Various status and implementation reports
```

---

## 🛠️ **Development Workflow**

### **Working on Frontend (React)**
```bash
cd apps/dispatcher-web
npm run dev
# Edit files in src/
# Hot reload enabled
```

### **Working on Backend (Node.js)**
```bash
# Edit thuranth-server.js or services/
# Restart server to see changes
node thuranth-server.js
```

### **Working on Mobile App**
```bash
# Edit mobile-server.js
# Restart server to see changes
node mobile-server.js
```

### **Working on Blockchain**
```bash
cd services/blockchain-service
# Edit src/main.js or chaincode/
node src/main.js
```

---

## 🧪 **Testing the System**

### **Complete Workflow Test**

1. **Create Parcel**:
   ```bash
   curl -X POST http://localhost:3001/api/warehouse/parcels \
     -H "Content-Type: application/json" \
     -d '{
       "sizeCategory": "MEDIUM",
       "weight": 5.0,
       "deliveryZone": "Koramangala",
       "slaDeadline": "2026-02-05T22:00:00.000Z",
       "specialHandling": {"fragile": true}
     }'
   ```

2. **Make Available** (triggers ML algorithm):
   ```bash
   curl -X POST http://localhost:3001/api/warehouse/parcels/[PARCEL_ID]/make-available
   ```

3. **Check Driver Notifications**:
   - Visit: http://localhost:19006
   - See ML algorithm scores and blockchain verification

4. **Accept Pickup** (triggers blockchain custody transfer):
   - Click "Accept" in mobile app
   - Verify blockchain custody chain

### **API Testing**
```bash
# Health check
curl http://localhost:3001/api/v1/health

# Get notifications
curl "http://localhost:3001/api/v1/notifications?driverId=driver-001"

# Blockchain verification
curl http://localhost:3007/api/blockchain/parcels/[TRACKING_ID]/verify
```

---

## 🔧 **Configuration**

### **Environment Variables**

#### **Main Server (.env)**
```env
PORT=3001
NODE_ENV=development
BLOCKCHAIN_SERVICE_URL=http://localhost:3007
```

#### **React Frontend (apps/dispatcher-web/.env)**
```env
VITE_API_BASE_URL=http://localhost:3001
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_key
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_key
```

### **Database Setup**

#### **Development (Mock Data)**
```bash
node create-tables.js
node create-sample-data.js
```

#### **Production (Supabase)**
```bash
# Run the SQL schema in Supabase SQL Editor
cat supabase-driver-algorithm-schema.sql
```

---

## 🚀 **Deployment**

### **Development**
- All services run locally
- Mock blockchain service
- Sample data

### **Production**
- Deploy to cloud (AWS/GCP/Azure)
- Real Hyperledger Fabric network
- Production database (Supabase)
- Environment-specific configurations

---

## 🤝 **Team Collaboration**

### **Git Workflow**
```bash
# Create feature branch
git checkout -b feature/your-feature-name

# Make changes and commit
git add .
git commit -m "feat: add your feature description"

# Push and create PR
git push origin feature/your-feature-name
```

### **Code Standards**
- **TypeScript**: Strict mode enabled
- **ESLint**: Configured for React and Node.js
- **Prettier**: Code formatting
- **Conventional Commits**: Commit message format

### **What's Included in Git**
✅ All source code (frontend & backend)  
✅ All TypeScript/JavaScript logic  
✅ All React components and pages  
✅ All API endpoints and services  
✅ All database schemas  
✅ All blockchain smart contracts  
✅ All ML algorithm implementations  
✅ All configuration files  
✅ All documentation  

### **What's Excluded from Git**
❌ node_modules/ (run `npm install`)  
❌ .env files (copy from .env.example)  
❌ Build outputs (generated during build)  
❌ Logs and cache files  
❌ Personal IDE settings  

---

## 📚 **Key Documentation**

- **[Driver Algorithm & Blockchain Setup](DRIVER_ALGORITHM_BLOCKCHAIN_SETUP.md)**: Complete technical implementation
- **[Supabase Setup Instructions](SUPABASE_SETUP_INSTRUCTIONS.md)**: Database configuration
- **[System Status Reports](SYSTEM_STATUS.md)**: Current implementation status

---

## 🆘 **Troubleshooting**

### **Common Issues**

#### **Port Already in Use**
```bash
# Kill process on port
lsof -ti:3001 | xargs kill -9
```

#### **Dependencies Issues**
```bash
# Clean install
rm -rf node_modules package-lock.json
npm install
```

#### **Environment Variables**
```bash
# Ensure .env files exist
ls -la .env*
cp .env.example .env
```

### **Getting Help**
1. Check the console logs for errors
2. Verify all services are running
3. Check API endpoints with curl
4. Review documentation files
5. Ask team members in Slack/Discord

---

## 🎯 **Next Steps for Team**

1. **Setup Development Environment**: Follow Quick Start guide
2. **Understand Architecture**: Review system components
3. **Test Complete Workflow**: Create parcel → ML algorithm → Blockchain
4. **Choose Your Focus Area**: Frontend, Backend, ML, or Blockchain
5. **Start Contributing**: Pick issues from project board

---

## 📞 **Contact & Support**

- **Project Lead**: [Your Name]
- **Repository**: [Your GitHub Repo]
- **Documentation**: Check `/docs` folder
- **Issues**: Use GitHub Issues for bug reports

---

**Happy Coding! 🚀**