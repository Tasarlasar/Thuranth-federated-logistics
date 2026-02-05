#!/bin/bash

# Thuranth Platform - Local Backend Startup Script
# This script starts all backend services locally while frontend runs on Vercel

echo "🚀 Starting Thuranth Platform Backend Services"
echo "=============================================="
echo ""

# Check if required files exist
if [ ! -f "thuranth-server.js" ]; then
    echo "❌ thuranth-server.js not found!"
    exit 1
fi

echo "📋 Starting Services:"
echo "1. Main API Server (Port 3001)"
echo "2. Mobile Server (Port 3007)"
echo "3. WebSocket Server (integrated)"
echo ""

# Kill any existing processes on these ports
echo "🧹 Cleaning up existing processes..."
lsof -ti:3001 | xargs kill -9 2>/dev/null || true
lsof -ti:3007 | xargs kill -9 2>/dev/null || true

echo "✅ Ports cleaned"
echo ""

# Start main server in background
echo "🔥 Starting Main API Server..."
node thuranth-server.js &
MAIN_PID=$!

# Wait a moment for main server to start
sleep 3

# Start mobile server in background
echo "📱 Starting Mobile Server..."
node mobile-server.js &
MOBILE_PID=$!

# Wait for servers to initialize
sleep 5

# Test server health
echo ""
echo "🧪 Testing Server Health..."

# Test main server
if curl -s http://localhost:3001/api/v1/health > /dev/null; then
    echo "✅ Main API Server: http://localhost:3001 (HEALTHY)"
else
    echo "❌ Main API Server: FAILED"
fi

# Test mobile server
if curl -s http://localhost:3007/health > /dev/null; then
    echo "✅ Mobile Server: http://localhost:3007 (HEALTHY)"
else
    echo "❌ Mobile Server: FAILED"
fi

echo ""
echo "🌐 Frontend URL: https://thuranth.vercel.app"
echo "🔧 Backend APIs: http://localhost:3001/api"
echo ""
echo "📊 Service Status:"
echo "- Main Server PID: $MAIN_PID"
echo "- Mobile Server PID: $MOBILE_PID"
echo ""
echo "🛑 To stop servers: kill $MAIN_PID $MOBILE_PID"
echo "📝 Logs: Check terminal output above"
echo ""
echo "✅ Backend services are running!"
echo "Visit https://thuranth.vercel.app to use the application"

# Keep script running to show logs
wait