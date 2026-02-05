# 🤖 Driver Selection Algorithms - Complete Guide

## 📍 **Algorithm Locations**

Your Thuranth Platform has **3 different driver selection algorithms** across different environments:

### 1. **Production Algorithm** (Enterprise-Grade)
**File**: `services/decision-engine/src/services/decision-engine.service.ts`
**Environment**: Full backend services
**Complexity**: Advanced multi-constraint system

### 2. **Main Server Algorithm** (Multi-Factor)
**File**: `thuranth-server.js` (lines 330-390)
**Environment**: Local development server
**Complexity**: 5-factor weighted scoring

### 3. **Vercel API Algorithm** (Simplified)
**File**: `api/decision-engine.js` (lines 10-50)
**Environment**: Production frontend (Vercel)
**Complexity**: 4-factor basic scoring

---

## 🎯 **Algorithm #1: Enterprise Decision Engine**

### **Location**: `services/decision-engine/src/services/decision-engine.service.ts`

### **Algorithm Type**: Multi-Criteria Decision Analysis (MCDA) with Constraint-Based Filtering

### **Core Logic**:
```typescript
async evaluateConsolidationRequest(request, parcel, candidateVehicles) {
  // 1. Evaluate all vehicles against constraints
  const vehicleEvaluations = await this.evaluateAllVehicles(parcel, candidateVehicles);
  
  // 2. Filter vehicles that pass ALL constraints
  const viableVehicles = vehicleEvaluations.filter(
    evaluation => evaluation.constraintAnalysis.overallResult === 'PASS'
  );
  
  // 3. Rank by confidence score and select best
  return this.generateDecision(request, viableVehicles);
}
```

### **Constraints Evaluated**:
1. **Capacity Constraint**: Weight + Volume availability
2. **SLA Constraint**: Time feasibility analysis
3. **Route Deviation Constraint**: Geographic optimization
4. **Trust Score Constraint**: Driver reliability threshold

### **Confidence Score Calculation**:
```typescript
// Weighted scoring with configurable weights
const weights = {
  capacity: 0.25,      // 25%
  sla: 0.30,          // 30%
  routeDeviation: 0.25, // 25%
  trustScore: 0.20     // 20%
};

confidenceScore = (
  capacityScore * weights.capacity +
  slaScore * weights.sla +
  deviationScore * weights.routeDeviation +
  trustScore * weights.trustScore
) * 100; // Convert to 0-100 scale
```

### **Features**:
- ✅ **Caching**: 5-minute TTL for performance
- ✅ **Parallel Processing**: Concurrent vehicle evaluation
- ✅ **Risk Assessment**: Multi-dimensional risk scoring
- ✅ **Shadow Mode**: Testing without affecting operations
- ✅ **Cost Estimation**: Fuel, time, carbon savings
- ✅ **Configuration**: Dynamic parameter updates

---

## 🎯 **Algorithm #2: Main Server Multi-Factor**

### **Location**: `thuranth-server.js` (lines 330-390)

### **Algorithm Type**: Weighted Sum Model (WSM) with 5 Factors

### **Core Logic**:
```javascript
function calculateDriverScore(driver, parcel) {
  const weights = {
    distance: 0.30,        // 30% - Proximity to pickup
    capacity: 0.20,        // 20% - Vehicle capacity match
    trustScore: 0.20,      // 20% - Driver reliability
    zoneFamiliarity: 0.15, // 15% - Area knowledge
    slaFeasibility: 0.15   // 15% - Time constraint feasibility
  };
  
  // Calculate individual scores (0-1 scale)
  const distanceScore = Math.max(0, 1 - (distance / 50));
  const capacityScore = (weightScore + volumeScore) / 2;
  const trustScore = driver.trustScore;
  const zoneFamiliarityScore = driver.zoneFamiliarity.includes(parcel.deliveryZone) ? 1 : 0.3;
  const slaScore = timeAvailable >= estimatedDeliveryTime ? 1 : Math.max(0, timeAvailable / estimatedDeliveryTime);
  
  // Weighted total score
  const totalScore = 
    (distanceScore * weights.distance) +
    (capacityScore * weights.capacity) +
    (trustScore * weights.trustScore) +
    (zoneFamiliarityScore * weights.zoneFamiliarity) +
    (slaScore * weights.slaFeasibility);
    
  return { driverId, driverName, totalScore, breakdown, metadata };
}
```

### **Distance Calculation** (Haversine Formula):
```javascript
function calculateDistance(loc1, loc2) {
  const R = 6371; // Earth's radius in km
  const dLat = (loc2.lat - loc1.lat) * Math.PI / 180;
  const dLng = (loc2.lng - loc1.lng) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(loc1.lat * Math.PI / 180) * Math.cos(loc2.lat * Math.PI / 180) *
    Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c; // Distance in kilometers
}
```

### **Scoring Breakdown**:

#### **1. Distance Score (30% weight)**
- **Formula**: `Math.max(0, 1 - (distance / 50))`
- **Logic**: Closer drivers get higher scores (max 50km range)
- **Example**: 5km = 0.9 score, 25km = 0.5 score, 50km+ = 0 score

#### **2. Capacity Score (20% weight)**
- **Weight Check**: `availableWeight >= parcelWeight ? 1 : 0`
- **Volume Check**: `availableVolume >= parcelVolume ? 1 : 0`
- **Final Score**: `(weightScore + volumeScore) / 2`

#### **3. Trust Score (20% weight)**
- **Range**: 0.0 to 1.0 (directly from driver profile)
- **Source**: Historical performance, customer ratings, completion rate

#### **4. Zone Familiarity (15% weight)**
- **Familiar Zone**: 1.0 score
- **Unfamiliar Zone**: 0.3 score (penalty but not elimination)
- **Logic**: Local knowledge improves delivery efficiency

#### **5. SLA Feasibility (15% weight)**
- **Time Available**: `(slaDeadline - currentTime) / (1000 * 60 * 60)` hours
- **Estimated Time**: `(distance / 25) + 1` hours (25km/h + 1hr handling)
- **Score**: `timeAvailable >= estimatedTime ? 1 : max(0, timeAvailable / estimatedTime)`

### **Selection Process**:
```javascript
function findCompatibleDriversWithScores(parcel) {
  return drivers
    .filter(driver => driver.status === 'available')  // Only available drivers
    .map(driver => calculateDriverScore(driver, parcel)) // Score each driver
    .sort((a, b) => b.totalScore - a.totalScore)      // Rank by score
    .slice(0, 3); // Return top 3 drivers
}
```

---

## 🎯 **Algorithm #3: Vercel API Simplified**

### **Location**: `api/decision-engine.js` (lines 10-50)

### **Algorithm Type**: Basic Weighted Scoring (4 Factors)

### **Core Logic**:
```javascript
function calculateDriverScore(driver, parcel, warehouseLocation) {
  // Simplified distance calculation
  const distance = Math.sqrt(
    Math.pow(driverLat - warehouseLocation.lat, 2) + 
    Math.pow(driverLng - warehouseLocation.lng, 2)
  ) * 111; // Rough km conversion
  
  // Scoring factors
  const distanceScore = Math.max(0, 100 - distance * 2); // Closer is better
  const capacityScore = getCapacityScore(driver.vehicle_type, parcel.size_category);
  const statusScore = driver.status === 'available' ? 100 : 0;
  const trustScore = 85; // Default trust score
  
  // Weighted total (different weights than main algorithm)
  const totalScore = (distanceScore * 0.3) + (capacityScore * 0.25) + (statusScore * 0.3) + (trustScore * 0.15);
  
  return { driver_id, driver_name, vehicle_type, distance_km, total_score, score_breakdown };
}
```

### **Capacity Compatibility Matrix**:
```javascript
const compatibility = {
  'SMALL': { 'SMALL': 100, 'MEDIUM': 80, 'LARGE': 60 },
  'MEDIUM': { 'SMALL': 90, 'MEDIUM': 100, 'LARGE': 85 },
  'LARGE': { 'SMALL': 70, 'MEDIUM': 90, 'LARGE': 100 }
};
```

### **Weights**:
- **Distance**: 30%
- **Capacity**: 25%
- **Status**: 30%
- **Trust**: 15%

---

## 📊 **Algorithm Comparison**

| Feature | Enterprise Engine | Main Server | Vercel API |
|---------|------------------|-------------|------------|
| **Complexity** | Advanced | Moderate | Simple |
| **Factors** | 4 constraints | 5 weighted factors | 4 basic factors |
| **Distance Calc** | Geographic optimization | Haversine formula | Simplified Euclidean |
| **Caching** | ✅ 5-min TTL | ❌ No caching | ❌ No caching |
| **Risk Assessment** | ✅ Multi-dimensional | ❌ Basic scoring | ❌ No risk analysis |
| **Configuration** | ✅ Dynamic updates | ✅ Static weights | ✅ Static weights |
| **Performance** | Parallel processing | Sequential | Sequential |
| **Constraints** | Hard constraints | Soft scoring | Basic filtering |

---

## 🔄 **When Each Algorithm is Used**

### **Enterprise Engine** (`decision-engine.service.ts`)
- **Environment**: Full microservices deployment
- **Triggered**: Complex consolidation requests
- **Use Case**: Production enterprise deployments

### **Main Server Algorithm** (`thuranth-server.js`)
- **Environment**: Local development, single server
- **Triggered**: Parcel made available for pickup
- **Use Case**: Development, testing, small deployments

### **Vercel API Algorithm** (`api/decision-engine.js`)
- **Environment**: Serverless production (Vercel)
- **Triggered**: Frontend API calls
- **Use Case**: Cloud-hosted frontend with serverless backend

---

## 🎯 **Algorithm Selection Flow**

```mermaid
graph TD
    A[Parcel Created] --> B{Environment?}
    B -->|Full Services| C[Enterprise Engine]
    B -->|Local Server| D[Main Server Algorithm]
    B -->|Vercel Production| E[Vercel API Algorithm]
    
    C --> F[Multi-Constraint Analysis]
    D --> G[5-Factor Weighted Scoring]
    E --> H[4-Factor Basic Scoring]
    
    F --> I[Best Driver Selected]
    G --> I
    H --> I
    
    I --> J[Driver Notified]
```

---

## 🛠️ **Customizing the Algorithms**

### **Modify Weights** (Main Server):
```javascript
// In thuranth-server.js, line ~332
const weights = {
  distance: 0.35,        // Increase distance importance
  capacity: 0.25,        // Increase capacity importance
  trustScore: 0.20,      // Keep trust score same
  zoneFamiliarity: 0.10, // Reduce zone familiarity
  slaFeasibility: 0.10   // Reduce SLA importance
};
```

### **Add New Factors**:
```javascript
// Add weather consideration
const weatherScore = getWeatherScore(driver.currentLocation);
const totalScore = 
  (distanceScore * weights.distance) +
  (capacityScore * weights.capacity) +
  (trustScore * weights.trustScore) +
  (zoneFamiliarityScore * weights.zoneFamiliarity) +
  (slaScore * weights.slaFeasibility) +
  (weatherScore * weights.weather); // New factor
```

### **Configure Enterprise Engine**:
```typescript
// Update configuration dynamically
decisionEngineService.updateConfiguration({
  confidenceScoreWeights: {
    capacity: 0.30,
    sla: 0.25,
    routeDeviation: 0.25,
    trustScore: 0.20
  }
});
```

---

## 📈 **Algorithm Performance Metrics**

### **Tracked Metrics**:
- **Selection Time**: Algorithm execution duration
- **Accuracy**: Driver acceptance rate
- **Efficiency**: Delivery success rate
- **Cost Savings**: Fuel and time optimization

### **Monitoring**:
```javascript
// Metrics are recorded in all algorithms
recordDecisionProcessing('consolidation', constraintResult, duration);
updateActiveVehicles(vehicleCount);
updatePendingDecisions(decisionCount);
```

---

## 🎯 **Key Takeaways**

1. **Multi-Algorithm Architecture**: Different algorithms for different environments
2. **Weighted Scoring**: All algorithms use weighted factors for decision making
3. **Distance Priority**: Geographic proximity is the highest weighted factor (30%)
4. **Constraint-Based**: Enterprise version uses hard constraints + scoring
5. **Configurable**: Weights and parameters can be adjusted
6. **Performance Optimized**: Caching and parallel processing in enterprise version
7. **Transparent**: Detailed scoring breakdown for driver notifications

Your driver selection system is sophisticated, multi-layered, and optimized for different deployment scenarios! 🚀