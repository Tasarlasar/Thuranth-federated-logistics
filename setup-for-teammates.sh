#!/bin/bash

# =============================================================================
# THURANTH PLATFORM - TEAM SETUP SCRIPT
# =============================================================================
# This script helps new team members set up the development environment
# Run this after cloning the repository

set -e

echo "🚛 Welcome to Thuranth Platform Setup!"
echo "======================================"
echo ""

# Check prerequisites
echo "📋 Checking prerequisites..."

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ from https://nodejs.org/"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js version $NODE_VERSION is too old. Please install Node.js 18+"
    exit 1
fi

echo "✅ Node.js $(node -v) found"

# Check npm
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed"
    exit 1
fi

echo "✅ npm $(npm -v) found"

# Check git
if ! command -v git &> /dev/null; then
    echo "❌ Git is not installed"
    exit 1
fi

echo "✅ Git found"
echo ""

# Install dependencies
echo "📦 Installing dependencies..."
echo "This may take a few minutes..."

# Install root dependencies
npm install

# Install frontend dependencies
echo "📱 Installing frontend dependencies..."
cd apps/dispatcher-web
npm install
cd ../..

echo "✅ Dependencies installed successfully!"
echo ""

# Setup environment files
echo "🔧 Setting up environment files..."

# Root .env
if [ ! -f .env ]; then
    if [ -f .env.example ]; then
        cp .env.example .env
        echo "✅ Created .env from .env.example"
    else
        echo "⚠️  No .env.example found, creating basic .env"
        cat > .env << EOF
PORT=3001
NODE_ENV=development
BLOCKCHAIN_SERVICE_URL=http://localhost:3007
EOF
    fi
else
    echo "✅ .env already exists"
fi

# Frontend .env
if [ ! -f apps/dispatcher-web/.env ]; then
    if [ -f apps/dispatcher-web/.env.example ]; then
        cp apps/dispatcher-web/.env.example apps/dispatcher-web/.env
        echo "✅ Created apps/dispatcher-web/.env from .env.example"
    else
        echo "⚠️  Creating basic frontend .env"
        cat > apps/dispatcher-web/.env << EOF
VITE_API_BASE_URL=http://localhost:3001
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_key_here
VITE_SUPABASE_URL=your_supabase_url_here
VITE_SUPABASE_ANON_KEY=your_supabase_key_here
EOF
    fi
else
    echo "✅ apps/dispatcher-web/.env already exists"
fi

echo ""

# Create helpful scripts
echo "📝 Creating helpful development scripts..."

# Create start-all script
cat > start-all.sh << 'EOF'
#!/bin/bash
echo "🚀 Starting all Thuranth services..."
echo "===================================="

# Function to run command in new terminal (macOS)
run_in_terminal() {
    if [[ "$OSTYPE" == "darwin"* ]]; then
        osascript -e "tell application \"Terminal\" to do script \"cd $(pwd) && $1\""
    else
        echo "Please run these commands in separate terminals:"
        echo "1. $1"
    fi
}

echo "Starting services in separate terminals..."

# Start main server
run_in_terminal "node thuranth-server.js"
sleep 2

# Start frontend
run_in_terminal "cd apps/dispatcher-web && npm run dev"
sleep 2

# Start mobile server
run_in_terminal "node mobile-server.js"
sleep 2

# Start blockchain service
run_in_terminal "cd services/blockchain-service && node src/main.js"

echo ""
echo "🎉 All services starting!"
echo ""
echo "📱 Access your applications:"
echo "   Dispatcher Dashboard: http://localhost:3000"
echo "   Driver Mobile App:    http://localhost:19006"
echo "   API Server:          http://localhost:3001"
echo "   Blockchain Service:   http://localhost:3007"
echo ""
echo "⏹️  To stop all services, close the terminal windows or press Ctrl+C in each"
EOF

chmod +x start-all.sh

# Create test script
cat > test-system.sh << 'EOF'
#!/bin/bash
echo "🧪 Testing Thuranth System..."
echo "============================="

# Test API health
echo "🔍 Testing API health..."
if curl -s http://localhost:3001/api/v1/health > /dev/null; then
    echo "✅ API server is running"
else
    echo "❌ API server is not responding. Make sure to start it first:"
    echo "   node thuranth-server.js"
    exit 1
fi

# Test blockchain service
echo "🔍 Testing blockchain service..."
if curl -s http://localhost:3007/health > /dev/null; then
    echo "✅ Blockchain service is running"
else
    echo "❌ Blockchain service is not responding. Make sure to start it first:"
    echo "   cd services/blockchain-service && node src/main.js"
    exit 1
fi

# Test frontend
echo "🔍 Testing frontend..."
if curl -s http://localhost:3000 > /dev/null; then
    echo "✅ Frontend is running"
else
    echo "❌ Frontend is not responding. Make sure to start it first:"
    echo "   cd apps/dispatcher-web && npm run dev"
    exit 1
fi

# Test mobile app
echo "🔍 Testing mobile app..."
if curl -s http://localhost:19006 > /dev/null; then
    echo "✅ Mobile app is running"
else
    echo "❌ Mobile app is not responding. Make sure to start it first:"
    echo "   node mobile-server.js"
    exit 1
fi

echo ""
echo "🎉 All services are running correctly!"
echo ""
echo "🧪 You can now test the complete workflow:"
echo "1. Visit http://localhost:3000 (Dispatcher Dashboard)"
echo "2. Go to 'Warehouse Intake' tab"
echo "3. Create a new parcel"
echo "4. Make it available for pickup"
echo "5. Visit http://localhost:19006 (Driver Mobile App)"
echo "6. See the notification with ML algorithm scores"
echo "7. Click 'Accept' to test blockchain integration"
EOF

chmod +x test-system.sh

echo "✅ Created start-all.sh and test-system.sh scripts"
echo ""

# Final instructions
echo "🎉 Setup Complete!"
echo "=================="
echo ""
echo "🚀 Next Steps:"
echo "1. Edit .env files with your API keys (Google Maps, Supabase)"
echo "2. Start all services: ./start-all.sh"
echo "3. Test the system: ./test-system.sh"
echo "4. Read the README.md for detailed documentation"
echo ""
echo "📱 Quick Start Commands:"
echo "   ./start-all.sh     # Start all services"
echo "   ./test-system.sh   # Test all services"
echo ""
echo "🌐 Application URLs:"
echo "   Dispatcher Dashboard: http://localhost:3000"
echo "   Driver Mobile App:    http://localhost:19006"
echo "   API Server:          http://localhost:3001"
echo "   Blockchain Service:   http://localhost:3007"
echo ""
echo "📚 Documentation:"
echo "   README.md                                    # Main documentation"
echo "   DRIVER_ALGORITHM_BLOCKCHAIN_SETUP.md        # Technical details"
echo "   SUPABASE_SETUP_INSTRUCTIONS.md              # Database setup"
echo ""
echo "🆘 Need Help?"
echo "   Check the README.md troubleshooting section"
echo "   Review console logs for errors"
echo "   Ask team members for assistance"
echo ""
echo "Happy coding! 🚀"