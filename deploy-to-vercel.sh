#!/bin/bash

# Thuranth Platform - Vercel Deployment Script
# This script helps you deploy the dispatcher web app to Vercel

set -e

echo "🚀 Thuranth Platform - Vercel Deployment"
echo "========================================"
echo ""

# Check if Vercel CLI is installed
if ! command -v vercel &> /dev/null; then
    echo "⚠️  Vercel CLI not found. Installing..."
    npm install -g vercel
fi

# Test build locally first
echo "📦 Testing build locally..."
npm run vercel-build

if [ $? -eq 0 ]; then
    echo "✅ Build successful!"
else
    echo "❌ Build failed. Please fix errors before deploying."
    exit 1
fi

echo ""
echo "🎯 Deployment Options:"
echo "1. Deploy to production (vercel --prod)"
echo "2. Deploy to preview (vercel)"
echo "3. Exit"
echo ""

read -p "Choose an option (1-3): " choice

case $choice in
    1)
        echo "🚀 Deploying to production..."
        vercel --prod
        ;;
    2)
        echo "🚀 Deploying to preview..."
        vercel
        ;;
    3)
        echo "👋 Exiting..."
        exit 0
        ;;
    *)
        echo "❌ Invalid option"
        exit 1
        ;;
esac

echo ""
echo "✅ Deployment complete!"
echo ""
echo "📝 Next Steps:"
echo "1. Visit your deployment URL"
echo "2. Configure environment variables in Vercel dashboard"
echo "3. Deploy backend services separately"
echo "4. Update API URLs in environment variables"
echo ""
echo "📚 See DEPLOYMENT_GUIDE.md for detailed instructions"