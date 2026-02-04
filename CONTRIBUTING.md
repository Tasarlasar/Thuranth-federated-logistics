# 🤝 Contributing to Thuranth Platform

Welcome to the Thuranth Platform development team! This guide will help you get started with contributing to our intelligent last-mile logistics platform.

## 🚀 **Quick Start for New Contributors**

### **1. First Time Setup**
```bash
# Clone the repository
git clone <your-repo-url>
cd thuranth-platform

# Run the setup script
./setup-for-teammates.sh

# Start all services
./start-all.sh
```

### **2. Test Your Setup**
```bash
# Test all services are running
./test-system.sh

# Visit the applications
open http://localhost:3000    # Dispatcher Dashboard
open http://localhost:19006   # Driver Mobile App
```

---

## 🏗️ **Development Workflow**

### **Branch Strategy**
```bash
# Create a feature branch
git checkout -b feature/your-feature-name

# Or for bug fixes
git checkout -b fix/bug-description

# Or for documentation
git checkout -b docs/documentation-update
```

### **Making Changes**
1. **Make your changes** in the appropriate files
2. **Test your changes** locally
3. **Run linting and formatting**:
   ```bash
   npm run lint
   npm run format
   ```
4. **Commit your changes** using conventional commits:
   ```bash
   git add .
   git commit -m "feat: add driver selection algorithm optimization"
   ```

### **Commit Message Format**
We use [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <description>

[optional body]

[optional footer(s)]
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

**Examples:**
```bash
git commit -m "feat(algorithm): add zone familiarity scoring"
git commit -m "fix(mobile): resolve notification display issue"
git commit -m "docs: update API documentation"
git commit -m "refactor(blockchain): optimize hash verification"
```

---

## 📁 **Project Areas & How to Contribute**

### **🤖 ML Algorithm (Driver Selection)**
**Files**: `thuranth-server.js` (lines 929-1150), `supabase-driver-algorithm-schema.sql`

**What you can work on:**
- Improve scoring algorithms
- Add new factors (weather, traffic, etc.)
- Optimize performance
- Add machine learning models

**Getting started:**
```bash
# Test the algorithm
curl -X POST http://localhost:3001/api/warehouse/parcels/[ID]/make-available
# Check console logs for algorithm results
```

### **🔗 Blockchain Integration**
**Files**: `services/blockchain-service/`, `services/blockchain-service/chaincode/`

**What you can work on:**
- Enhance smart contracts
- Add new blockchain features
- Improve verification logic
- Add compliance reporting

**Getting started:**
```bash
cd services/blockchain-service
node src/main.js
# Test blockchain APIs
curl http://localhost:3007/api/blockchain/parcels/[TRACKING_ID]
```

### **📱 Frontend (React Dashboard)**
**Files**: `apps/dispatcher-web/src/`

**What you can work on:**
- Improve UI/UX
- Add new dashboard features
- Enhance data visualization
- Mobile responsiveness

**Getting started:**
```bash
cd apps/dispatcher-web
npm run dev
# Edit files in src/, hot reload enabled
```

### **📱 Mobile App (Driver Interface)**
**Files**: `mobile-server.js`

**What you can work on:**
- Improve driver experience
- Add new notification features
- Enhance real-time updates
- Add offline capabilities

**Getting started:**
```bash
node mobile-server.js
# Visit http://localhost:19006
# Edit mobile-server.js and restart
```

### **🔧 Backend APIs**
**Files**: `thuranth-server.js`, `services/`

**What you can work on:**
- Add new API endpoints
- Improve performance
- Add authentication
- Enhance error handling

**Getting started:**
```bash
node thuranth-server.js
# Test APIs with curl or Postman
curl http://localhost:3001/api/v1/health
```

---

## 🧪 **Testing Guidelines**

### **Before Submitting**
1. **Test your changes locally**:
   ```bash
   ./test-system.sh
   ```

2. **Run the complete workflow**:
   - Create a parcel in warehouse
   - Make it available
   - Check mobile app notifications
   - Accept pickup
   - Verify blockchain integration

3. **Check for errors**:
   - No console errors in browser
   - No server errors in terminal
   - All API endpoints responding

### **Testing Different Components**

#### **Algorithm Testing**
```bash
# Create test parcel
curl -X POST http://localhost:3001/api/warehouse/parcels \
  -H "Content-Type: application/json" \
  -d '{"sizeCategory":"MEDIUM","deliveryZone":"Koramangala","slaDeadline":"2026-02-05T22:00:00.000Z"}'

# Make available (triggers algorithm)
curl -X POST http://localhost:3001/api/warehouse/parcels/[PARCEL_ID]/make-available

# Check algorithm results in server console
```

#### **Blockchain Testing**
```bash
# Check blockchain health
curl http://localhost:3007/health

# Verify parcel on blockchain
curl http://localhost:3007/api/blockchain/parcels/[TRACKING_ID]

# Check custody chain
curl http://localhost:3007/api/blockchain/parcels/[TRACKING_ID]/verify
```

#### **Frontend Testing**
- Visit http://localhost:3000
- Test all tabs and features
- Check responsive design
- Verify real-time updates

#### **Mobile Testing**
- Visit http://localhost:19006
- Test notification display
- Test accept/reject functionality
- Verify algorithm score display

---

## 🎯 **Code Standards**

### **TypeScript/JavaScript**
- Use TypeScript where possible
- Follow ESLint rules
- Use meaningful variable names
- Add comments for complex logic
- Handle errors gracefully

### **React Components**
- Use functional components with hooks
- Keep components small and focused
- Use TypeScript interfaces for props
- Follow React best practices

### **API Design**
- Use RESTful conventions
- Return consistent response formats
- Include proper error messages
- Add input validation

### **Database**
- Use proper SQL formatting
- Add comments to complex queries
- Follow naming conventions
- Include migration scripts

---

## 🐛 **Bug Reports**

When reporting bugs, include:

1. **Steps to reproduce**
2. **Expected behavior**
3. **Actual behavior**
4. **Screenshots/logs** if applicable
5. **Environment details** (OS, Node version, etc.)

**Template:**
```markdown
## Bug Description
Brief description of the bug

## Steps to Reproduce
1. Go to...
2. Click on...
3. See error

## Expected Behavior
What should happen

## Actual Behavior
What actually happens

## Environment
- OS: macOS/Windows/Linux
- Node.js: v18.x.x
- Browser: Chrome/Firefox/Safari
```

---

## 💡 **Feature Requests**

When suggesting features:

1. **Describe the problem** you're trying to solve
2. **Propose a solution**
3. **Consider alternatives**
4. **Think about implementation** complexity

---

## 🆘 **Getting Help**

### **Common Issues**

#### **Port Already in Use**
```bash
# Kill process on port
lsof -ti:3001 | xargs kill -9
```

#### **Dependencies Issues**
```bash
# Clean reinstall
npm run clean
```

#### **Environment Variables**
```bash
# Check .env files exist
ls -la .env*
# Copy from examples if missing
cp .env.example .env
```

### **Where to Ask for Help**
1. **Check existing documentation** first
2. **Search closed issues** on GitHub
3. **Ask in team chat** (Slack/Discord)
4. **Create a GitHub issue** for bugs
5. **Schedule a pair programming session**

---

## 🎉 **Recognition**

We appreciate all contributions! Contributors will be:
- **Mentioned in release notes**
- **Added to contributors list**
- **Recognized in team meetings**
- **Given credit in documentation**

---

## 📚 **Additional Resources**

- **[README.md](README.md)**: Main project documentation
- **[DRIVER_ALGORITHM_BLOCKCHAIN_SETUP.md](DRIVER_ALGORITHM_BLOCKCHAIN_SETUP.md)**: Technical deep dive
- **[SUPABASE_SETUP_INSTRUCTIONS.md](SUPABASE_SETUP_INSTRUCTIONS.md)**: Database setup
- **API Documentation**: Available at http://localhost:3001/api/docs (when running)

---

## 🚀 **Ready to Contribute?**

1. **Pick an issue** from the GitHub issues
2. **Comment on the issue** to let others know you're working on it
3. **Create a branch** and start coding
4. **Test your changes** thoroughly
5. **Submit a pull request**
6. **Respond to review feedback**
7. **Celebrate** when it's merged! 🎉

---

**Thank you for contributing to Thuranth Platform! Together, we're revolutionizing last-mile logistics! 🚛✨**