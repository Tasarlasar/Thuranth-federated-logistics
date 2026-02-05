#!/bin/bash

# Thuranth Project Deployment Script for Secondary Repository
# This script will help deploy the complete Thuranth project to team_porygon repository

echo "🚀 Thuranth Project Deployment to Secondary Repository"
echo "=================================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Check if we're in the right directory
if [ ! -f "package.json" ] || [ ! -d "apps" ]; then
    print_error "Please run this script from the Thuranth project root directory"
    exit 1
fi

print_status "Current project structure verified"

# Create a temporary directory for the new repo
TEMP_DIR="thuranth_secondary_deploy"
SECONDARY_REPO="https://github.com/Selcia-08/team_porygon.git"

print_status "Creating temporary deployment directory..."
rm -rf $TEMP_DIR
mkdir $TEMP_DIR
cd $TEMP_DIR

print_status "Cloning secondary repository..."
git clone $SECONDARY_REPO .

if [ $? -ne 0 ]; then
    print_error "Failed to clone secondary repository. Please check:"
    echo "  1. Repository URL is correct"
    echo "  2. You have access to the repository"
    echo "  3. Repository exists and is accessible"
    exit 1
fi

print_status "Secondary repository cloned successfully"

# Remove existing files (except .git)
print_status "Preparing repository for new content..."
find . -maxdepth 1 -not -name '.' -not -name '.git' -exec rm -rf {} +

# Copy all project files
print_status "Copying Thuranth project files..."
cd ..
cp -r * $TEMP_DIR/ 2>/dev/null || true
cp -r .* $TEMP_DIR/ 2>/dev/null || true

cd $TEMP_DIR

# Remove the temporary deployment script from the copied files
rm -f deploy-to-secondary-repo.sh

# Create a comprehensive README for the secondary repo
cat > README.md << 'EOF'
# Thuranth - Complete Logistics Management System

This is the complete Thuranth project - a comprehensive logistics management system with real-time tracking, decision engine, and mobile applications.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Supabase account
- Firebase account (for authentication)

### Installation

1. **Clone and Install**
   ```bash
   git clone https://github.com/Selcia-08/team_porygon.git
   cd team_porygon
   npm install
   ```

2. **Environment Setup**
   ```bash
   # Copy environment files
   cp .env.example .env
   cp apps/dispatcher-web/.env.example apps/dispatcher-web/.env
   cp apps/driver-mobile/.env.example apps/driver-mobile/.env
   ```

3. **Configure Environment Variables**
   - Update `.env` with your Supabase credentials
   - Update Firebase configuration in `apps/dispatcher-web/.env`
   - Update mobile app configuration in `apps/driver-mobile/.env`

4. **Database Setup**
   ```bash
   # Run database migrations
   node create-tables.js
   node create-sample-data.js
   ```

5. **Start Development**
   ```bash
   # Start backend services
   ./start-local-backend.sh
   
   # In another terminal - Start web app
   cd apps/dispatcher-web
   npm run dev
   
   # In another terminal - Start mobile app
   cd apps/driver-mobile
   npm start
   ```

## 📱 Applications

### Web Dashboard (Dispatcher)
- **Location**: `apps/dispatcher-web/`
- **Port**: `http://localhost:5173`
- **Features**: Fleet management, decision center, analytics, vehicle tracking

### Mobile App (Driver)
- **Location**: `apps/driver-mobile/`
- **Platform**: React Native (Expo)
- **Features**: Route optimization, real-time updates, parcel management

## 🏗️ Architecture

### Backend Services
- **API Gateway**: `services/api-gateway/`
- **Decision Engine**: `services/decision-engine/`
- **Blockchain Service**: `services/blockchain-service/`
- **Notification Service**: `services/notification-service/`
- **Trust Score Engine**: `services/trust-score-engine/`
- **Audit Service**: `services/audit-service/`
- **Configuration Service**: `services/configuration-service/`

### Shared Packages
- **Database**: `packages/database/`
- **Shared Types**: `packages/shared-types/`
- **Shared Utils**: `packages/shared-utils/`
- **Supabase Client**: `packages/supabase-client/`
- **Workflow Engine**: `packages/workflow-engine/`
- **Service Discovery**: `packages/service-discovery/`

## 🚀 Deployment

### Vercel Deployment
```bash
# Deploy to Vercel
./deploy-to-vercel.sh
```

### Docker Deployment
```bash
# Start with Docker
docker-compose up -d
```

### Manual Deployment
See `DEPLOYMENT_GUIDE.md` for detailed deployment instructions.

## 🔧 Configuration

### Environment Variables
- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_ANON_KEY`: Your Supabase anonymous key
- `FIREBASE_API_KEY`: Firebase API key
- `FIREBASE_PROJECT_ID`: Firebase project ID

### Database Schema
The complete database schema is available in:
- `packages/supabase-client/schema.sql`
- `docker/postgres/init.sql`

## 📊 Features

### ✅ Completed Features
- **Authentication**: Firebase Auth integration
- **Real-time Updates**: WebSocket connections
- **Fleet Management**: Vehicle tracking and management
- **Decision Engine**: AI-powered routing decisions
- **Mobile App**: Complete driver mobile application
- **Dashboard**: Comprehensive dispatcher dashboard
- **Blockchain**: Parcel tracking and verification
- **Notifications**: Real-time notification system
- **Analytics**: Performance metrics and reporting
- **Warehouse Management**: Inventory and parcel management

### 🔄 System Status
- **Backend Services**: ✅ Fully operational
- **Web Dashboard**: ✅ Production ready
- **Mobile App**: ✅ Production ready
- **Database**: ✅ Schema complete
- **Authentication**: ✅ Firebase integrated
- **Real-time Features**: ✅ WebSocket implemented
- **Deployment**: ✅ Vercel ready

## 🧪 Testing

```bash
# Run all tests
npm test

# Run integration tests
node integration-tests.js

# Run system validation
node final-test-report.js
```

## 📚 Documentation

- `API_ENDPOINTS.md` - Complete API documentation
- `DEPLOYMENT_GUIDE.md` - Deployment instructions
- `ARCHITECTURE_CLEANUP_COMPLETE.md` - System architecture
- `COMPLETE_IMPLEMENTATION_SUMMARY.md` - Implementation details

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Check the documentation files in the root directory
- Review the implementation summaries
- Check the system status reports

---

**Project Status**: ✅ Production Ready
**Last Updated**: $(date)
**Version**: 1.0.0
EOF

# Add all files to git
print_status "Adding all files to git..."
git add .

# Commit the changes
print_status "Committing changes..."
git commit -m "Complete Thuranth logistics management system

Features:
- ✅ Web dashboard with fleet management
- ✅ Mobile driver application  
- ✅ Real-time tracking and notifications
- ✅ AI-powered decision engine
- ✅ Blockchain parcel verification
- ✅ Complete authentication system
- ✅ Warehouse management
- ✅ Analytics and reporting
- ✅ Production-ready deployment

Architecture:
- Microservices backend
- React web dashboard
- React Native mobile app
- Supabase database
- Firebase authentication
- WebSocket real-time updates
- Docker containerization
- Vercel deployment ready

Status: Production Ready ✅"

print_status "Pushing to secondary repository..."
git push origin main

if [ $? -eq 0 ]; then
    print_status "🎉 SUCCESS! Project deployed to secondary repository"
    echo ""
    echo "Repository URL: $SECONDARY_REPO"
    echo "You can now access the complete project at: https://github.com/Selcia-08/team_porygon"
    echo ""
    print_status "Next steps:"
    echo "1. Update environment variables in the new repository"
    echo "2. Set up Supabase and Firebase credentials"
    echo "3. Deploy to Vercel using the included deployment script"
    echo "4. Test the applications"
else
    print_error "Failed to push to secondary repository"
    echo "Please check your git credentials and repository permissions"
fi

# Cleanup
cd ..
rm -rf $TEMP_DIR

print_status "Deployment script completed"
EOF