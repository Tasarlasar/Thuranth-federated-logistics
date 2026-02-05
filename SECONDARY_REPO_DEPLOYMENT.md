# Deploy Thuranth to Secondary Repository (team_porygon)

## Option 1: Automated Deployment (Recommended)

Run the deployment script:
```bash
./deploy-to-secondary-repo.sh
```

This script will:
1. Clone the secondary repository
2. Copy all project files
3. Create a comprehensive README
4. Commit and push everything

## Option 2: Manual Deployment

If the automated script doesn't work, follow these steps:

### Step 1: Clone the Secondary Repository
```bash
# In a new directory
git clone https://github.com/Selcia-08/team_porygon.git
cd team_porygon
```

### Step 2: Clear Existing Content
```bash
# Remove all existing files (keep .git)
find . -maxdepth 1 -not -name '.' -not -name '.git' -exec rm -rf {} +
```

### Step 3: Copy Thuranth Project
```bash
# From your Thuranth project directory, copy everything
cp -r /path/to/thuranth/* /path/to/team_porygon/
cp -r /path/to/thuranth/.* /path/to/team_porygon/ 2>/dev/null || true
```

### Step 4: Commit and Push
```bash
cd /path/to/team_porygon
git add .
git commit -m "Complete Thuranth logistics management system - Production Ready"
git push origin main
```

## Option 3: Using Git Bundle

If you have permission issues, use the git bundle:

### Step 1: Create Bundle (Already Done)
```bash
# Bundle is already created: thuranth-complete.bundle
```

### Step 2: Clone and Apply Bundle
```bash
# Clone empty secondary repo
git clone https://github.com/Selcia-08/team_porygon.git
cd team_porygon

# Apply the bundle
git pull /path/to/thuranth-complete.bundle main

# Push to secondary repo
git push origin main
```

## Verification

After deployment, verify the secondary repository contains:

### ✅ Core Applications
- `apps/dispatcher-web/` - Web dashboard
- `apps/driver-mobile/` - Mobile app

### ✅ Backend Services
- `services/api-gateway/`
- `services/decision-engine/`
- `services/blockchain-service/`
- `services/notification-service/`
- `services/trust-score-engine/`
- `services/audit-service/`
- `services/configuration-service/`

### ✅ Shared Packages
- `packages/database/`
- `packages/shared-types/`
- `packages/shared-utils/`
- `packages/supabase-client/`
- `packages/workflow-engine/`
- `packages/service-discovery/`

### ✅ Configuration Files
- `package.json`
- `docker-compose.yml`
- `vercel.json`
- Environment files (`.env.example`)

### ✅ Documentation
- `README.md`
- `DEPLOYMENT_GUIDE.md`
- `API_ENDPOINTS.md`
- All implementation summaries

### ✅ Deployment Scripts
- `deploy-to-vercel.sh`
- `start-local-backend.sh`

## Post-Deployment Setup

After successful deployment to secondary repo:

1. **Update Environment Variables**
   - Copy `.env.example` to `.env`
   - Update Supabase credentials
   - Update Firebase configuration

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Setup Database**
   ```bash
   node create-tables.js
   node create-sample-data.js
   ```

4. **Test Applications**
   ```bash
   # Start backend
   ./start-local-backend.sh
   
   # Start web app
   cd apps/dispatcher-web && npm run dev
   
   # Start mobile app
   cd apps/driver-mobile && npm start
   ```

5. **Deploy to Production**
   ```bash
   ./deploy-to-vercel.sh
   ```

## Troubleshooting

### Permission Denied
- Ensure you have push access to the secondary repository
- Check if you need to authenticate with GitHub
- Try using SSH instead of HTTPS

### Large File Issues
- The project includes all necessary files
- If you encounter size issues, consider using Git LFS
- Remove `node_modules` directories before pushing

### Missing Files
- Ensure all hidden files (starting with .) are copied
- Check that the bundle includes all commits
- Verify the source project is complete

## Success Indicators

✅ Repository URL accessible: https://github.com/Selcia-08/team_porygon
✅ All project files present
✅ README.md shows complete project description
✅ Package.json contains all dependencies
✅ Environment examples are included
✅ Deployment scripts are executable
✅ Documentation is comprehensive

The secondary repository should now contain the complete, production-ready Thuranth logistics management system.