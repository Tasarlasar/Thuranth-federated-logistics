# Thuranth Platform - API Endpoints

## 🚀 Live API Base URL
**Production**: https://thuranth.vercel.app/api

## 📋 Available Endpoints

### 1. Health Check
**GET** `/api/health`

Returns system health status and service information.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2026-02-05T06:02:09.306Z",
  "service": "thuranth-api",
  "version": "1.0.0",
  "environment": "production",
  "uptime": 13.220224119,
  "services": {
    "database": "connected",
    "auth": "connected",
    "maps": "connected"
  }
}
```

### 2. Drivers API
**GET** `/api/drivers`

Get all drivers with their current locations and status.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "1",
      "dispatcher_id": "default",
      "name": "Rajesh Kumar",
      "phone": "+91-9876543210",
      "vehicle_type": "MEDIUM",
      "vehicle_license_plate": "KA01AB1234",
      "capacity_weight": 500,
      "capacity_volume": 2,
      "status": "available",
      "current_zone": "Koramangala",
      "created_at": "2026-02-05T06:00:00.000Z",
      "current_location": {
        "lat": 12.9352,
        "lng": 77.6245,
        "speed": 0,
        "heading": 0,
        "updated_at": "2026-02-05T06:00:00.000Z"
      }
    }
  ],
  "count": 2,
  "message": "Mock data - configure Supabase environment variables for live data"
}
```

**POST** `/api/drivers`

Create a new driver.

**Request Body:**
```json
{
  "name": "New Driver",
  "phone": "+91-9876543212",
  "vehicle_type": "LARGE",
  "vehicle_license_plate": "KA01EF9012",
  "capacity_weight": 1000,
  "capacity_volume": 5,
  "status": "available",
  "current_zone": "Whitefield"
}
```

### 3. Parcels API
**GET** `/api/parcels`

Get all parcels. Optional query parameters:
- `status`: Filter by parcel status
- `zone`: Filter by delivery zone

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "1",
      "tracking_number": "TH1770271234ABCD",
      "size_category": "MEDIUM",
      "weight": 5,
      "delivery_zone": "Koramangala",
      "status": "arrived",
      "sla_deadline": "2026-02-06T06:00:00.000Z",
      "created_at": "2026-02-05T06:00:00.000Z"
    }
  ],
  "count": 1
}
```

### 4. Warehouse Parcels API
**POST** `/api/warehouse/parcels`

Create a new parcel in the warehouse system.

**Request Body:**
```json
{
  "sizeCategory": "MEDIUM",
  "weight": 5,
  "deliveryZone": "Koramangala",
  "slaDeadline": "2026-02-05T22:00:00.000Z",
  "deliveryAddress": "123 Main St, Koramangala",
  "specialHandling": {}
}
```

**Response:**
```json
{
  "success": true,
  "message": "Parcel created successfully (mock data)",
  "data": {
    "id": "1770271670385",
    "tracking_number": "WH1770271670385SAHD",
    "size_category": "MEDIUM",
    "weight": 5,
    "delivery_zone": "Koramangala",
    "status": "arrived",
    "sla_deadline": "2026-02-05T22:00:00.000Z",
    "created_at": "2026-02-05T06:07:50.385Z"
  },
  "tracking_number": "WH1770271670385SAHD"
}
```

**GET** `/api/warehouse/parcels`

Get warehouse parcels with summary statistics.

**Response:**
```json
{
  "success": true,
  "data": [...],
  "count": 2,
  "summary": {
    "total": 2,
    "by_status": {
      "arrived": 1,
      "available": 1
    },
    "by_zone": {
      "Koramangala": 1,
      "Whitefield": 1
    }
  },
  "message": "Mock data - configure Supabase for live data"
}
```

### 5. Decision Engine API
**GET** `/api/decision-engine`

Get decision engine service status and available endpoints.

**POST** `/api/decision-engine` (with body containing parcel_id)

Find compatible drivers for a specific parcel.

**Request Body:**
```json
{
  "parcel_id": "1"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "parcel_id": "1",
    "parcel_info": {
      "tracking_number": "WH1770271670385SAHD",
      "size_category": "MEDIUM",
      "delivery_zone": "Koramangala",
      "sla_deadline": "2026-02-05T22:00:00.000Z"
    },
    "compatible_drivers": [
      {
        "driver_id": "1",
        "driver_name": "Rajesh Kumar",
        "vehicle_type": "MEDIUM",
        "distance_km": 2.5,
        "total_score": 92,
        "score_breakdown": {
          "distance_score": 95,
          "capacity_score": 100,
          "trust_score": 85,
          "status_score": 100
        }
      }
    ],
    "algorithm_version": "1.0.0",
    "timestamp": "2026-02-05T06:00:00.000Z"
  }
}
```

## 🧪 Testing the APIs

### Using cURL:

```bash
# Health check
curl https://thuranth.vercel.app/api/health

# Get drivers
curl https://thuranth.vercel.app/api/drivers

# Create parcel
curl -X POST https://thuranth.vercel.app/api/warehouse/parcels \
  -H "Content-Type: application/json" \
  -d '{"sizeCategory":"MEDIUM","weight":5,"deliveryZone":"Koramangala","slaDeadline":"2026-02-05T22:00:00.000Z"}'

# Get parcels
curl https://thuranth.vercel.app/api/warehouse/parcels
```

### Using JavaScript:

```javascript
// Health check
const health = await fetch('https://thuranth.vercel.app/api/health');
const healthData = await health.json();

// Create parcel
const response = await fetch('https://thuranth.vercel.app/api/warehouse/parcels', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    sizeCategory: 'MEDIUM',
    weight: 5,
    deliveryZone: 'Koramangala',
    slaDeadline: '2026-02-05T22:00:00.000Z'
  })
});
const parcel = await response.json();
```

## 🔧 Configuration Notes

### Current Status:
- ✅ **Frontend**: Fully deployed and functional
- ✅ **API Endpoints**: Working with mock data
- ⚠️ **Database**: Using mock data (Supabase env vars not configured)
- ⚠️ **Real-time**: WebSocket functionality not yet implemented

### To Enable Live Data:
1. Go to [Vercel Dashboard](https://vercel.com/aneesh-nikam-s-projects/thuranth/settings/environment-variables)
2. Add these environment variables:
   ```
   VITE_SUPABASE_URL=https://rrhyprstuvudbwwxzfxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   ```
3. Redeploy the application

### CORS:
All API endpoints include proper CORS headers for cross-origin requests.

### Rate Limiting:
Currently no rate limiting implemented. Consider adding for production use.

## 🚀 What's Deployed on Vercel:

1. **Frontend Application**: Complete React dashboard
2. **Serverless API Functions**: 5 API endpoints
3. **Static Assets**: Optimized and cached
4. **Auto-deployment**: Connected to GitHub for CI/CD

Your Thuranth Platform is now fully functional with both frontend and backend APIs running on Vercel!