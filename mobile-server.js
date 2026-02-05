const express = require('express');
const path = require('path');

const app = express();
const PORT = 19006; // Standard Expo port

app.use(express.static('public'));
app.use(express.json());

// API proxy to avoid CORS issues
app.get('/api/v1/notifications', async (req, res) => {
  try {
    const { driverId, status } = req.query;
    const apiUrl = `http://localhost:3001/api/v1/notifications?driverId=${driverId}${status ? `&status=${status}` : ''}`;
    
    const fetch = (await import('node-fetch')).default;
    const response = await fetch(apiUrl);
    const data = await response.json();
    
    res.json(data);
  } catch (error) {
    console.error('Proxy error:', error);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

// API proxy for driver login
app.post('/api/driver/login', async (req, res) => {
  try {
    const apiUrl = 'http://localhost:3001/api/driver/login';
    
    const fetch = (await import('node-fetch')).default;
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body)
    });
    const data = await response.json();
    
    res.json(data);
  } catch (error) {
    console.error('Proxy error:', error);
    res.status(500).json({ error: 'Failed to login' });
  }
});

// API proxy for driver profile
app.get('/api/driver/profile/:driverId', async (req, res) => {
  try {
    const { driverId } = req.params;
    const apiUrl = `http://localhost:3001/api/driver/profile/${driverId}`;
    
    const fetch = (await import('node-fetch')).default;
    const response = await fetch(apiUrl);
    const data = await response.json();
    
    res.json(data);
  } catch (error) {
    console.error('Proxy error:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// API proxy for driver status
app.get('/api/driver/:driverId/status', async (req, res) => {
  try {
    const { driverId } = req.params;
    const apiUrl = `http://localhost:3001/api/driver/${driverId}/status`;
    
    const fetch = (await import('node-fetch')).default;
    const response = await fetch(apiUrl);
    const data = await response.json();
    
    res.json(data);
  } catch (error) {
    console.error('Proxy error:', error);
    res.status(500).json({ error: 'Failed to fetch status' });
  }
});

// API proxy for updating driver status
app.post('/api/driver/:driverId/status', async (req, res) => {
  try {
    const { driverId } = req.params;
    const apiUrl = `http://localhost:3001/api/driver/${driverId}/status`;
    
    const fetch = (await import('node-fetch')).default;
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body)
    });
    const data = await response.json();
    
    res.json(data);
  } catch (error) {
    console.error('Proxy error:', error);
    res.status(500).json({ error: 'Failed to update status' });
  }
});

// API proxy for notification responses
app.post('/api/v1/notifications/:notificationId/accept', async (req, res) => {
  try {
    const { notificationId } = req.params;
    const apiUrl = `http://localhost:3001/api/v1/notifications/${notificationId}/accept`;
    
    const fetch = (await import('node-fetch')).default;
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body)
    });
    const data = await response.json();
    
    res.json(data);
  } catch (error) {
    console.error('Proxy error:', error);
    res.status(500).json({ error: 'Failed to respond to notification' });
  }
});

// API proxy for driver responses
app.post('/api/v1/drivers/:driverId/pickup/:parcelId/accept', async (req, res) => {
  try {
    const { driverId, parcelId } = req.params;
    const apiUrl = `http://localhost:3001/api/v1/drivers/${driverId}/pickup/${parcelId}/accept`;
    
    const fetch = (await import('node-fetch')).default;
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body)
    });
    const data = await response.json();
    
    res.json(data);
  } catch (error) {
    console.error('Proxy error:', error);
    res.status(500).json({ error: 'Failed to accept pickup' });
  }
});

app.post('/api/v1/drivers/:driverId/notifications/:notificationId/respond', async (req, res) => {
  try {
    const { driverId, notificationId } = req.params;
    const apiUrl = `http://localhost:3001/api/v1/drivers/${driverId}/notifications/${notificationId}/respond`;
    
    const fetch = (await import('node-fetch')).default;
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body)
    });
    const data = await response.json();
    
    res.json(data);
  } catch (error) {
    console.error('Proxy error:', error);
    res.status(500).json({ error: 'Failed to respond to notification' });
  }
});

// API proxy for warehouse parcels
app.get('/api/warehouse/parcels', async (req, res) => {
  try {
    const apiUrl = 'http://localhost:3001/api/warehouse/parcels';
    
    const fetch = (await import('node-fetch')).default;
    const response = await fetch(apiUrl);
    const data = await response.json();
    
    res.json(data);
  } catch (error) {
    console.error('Proxy error:', error);
    res.status(500).json({ error: 'Failed to fetch parcels' });
  }
});

// API proxy for parcel assignment
app.post('/api/warehouse/parcels/:id/assign', async (req, res) => {
  try {
    const { id } = req.params;
    const apiUrl = `http://localhost:3001/api/warehouse/parcels/${id}/assign`;
    
    const fetch = (await import('node-fetch')).default;
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body)
    });
    const data = await response.json();
    
    res.json(data);
  } catch (error) {
    console.error('Proxy error:', error);
    res.status(500).json({ error: 'Failed to assign parcel' });
  }
});

app.get('/', (req, res) => {
  res.send(`
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Thuranth Driver App</title>
    <script src="https://unpkg.com/react@18/umd/react.development.js"></script>
    <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
    <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f5f5; }
        .mobile-container { max-width: 375px; margin: 0 auto; background: white; min-height: 100vh; box-shadow: 0 0 20px rgba(0,0,0,0.1); }
        .header { background: linear-gradient(135deg, #1a365d, #2d3748); color: white; padding: 1.5rem 1rem; text-align: center; }
        .header h1 { font-size: 1.25rem; font-weight: 600; margin-bottom: 0.25rem; }
        .header p { opacity: 0.9; font-size: 0.875rem; }
        .content { padding: 1rem; }
        .notification-card { background: linear-gradient(135deg, #e6fffa, #f0fff4); border: 1px solid #81e6d9; border-radius: 12px; padding: 1.25rem; margin-bottom: 1rem; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .notification-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem; }
        .notification-type { background: #38a169; color: white; padding: 0.375rem 0.75rem; border-radius: 20px; font-size: 0.75rem; font-weight: 600; }
        .notification-time { font-size: 0.75rem; color: #4a5568; }
        .notification-details { color: #2d3748; margin-bottom: 1rem; line-height: 1.5; }
        .notification-details strong { color: #1a365d; }
        .notification-actions { display: flex; gap: 0.75rem; }
        .btn { padding: 0.875rem 1rem; border: none; border-radius: 8px; font-weight: 600; cursor: pointer; flex: 1; transition: all 0.2s; font-size: 0.875rem; }
        .btn-accept { background: linear-gradient(135deg, #38a169, #48bb78); color: white; }
        .btn-accept:hover { transform: translateY(-1px); box-shadow: 0 4px 8px rgba(56, 161, 105, 0.3); }
        .btn-escalate { background: linear-gradient(135deg, #ed8936, #f6ad55); color: white; }
        .btn-escalate:hover { transform: translateY(-1px); box-shadow: 0 4px 8px rgba(237, 137, 54, 0.3); }
        .status-card { background: linear-gradient(135deg, #f7fafc, #edf2f7); border-radius: 12px; padding: 1.25rem; margin-bottom: 1rem; border: 1px solid #e2e8f0; }
        .status-header { font-weight: 600; color: #2d3748; margin-bottom: 0.75rem; font-size: 1rem; }
        .status-details { color: #4a5568; font-size: 0.875rem; line-height: 1.6; }
        .status-details div { margin-bottom: 0.5rem; }
        .privacy-notice { background: linear-gradient(135deg, #fef5e7, #fefcbf); border: 1px solid #f6e05e; border-radius: 12px; padding: 1.25rem; margin-bottom: 1rem; }
        .privacy-notice h3 { color: #744210; margin-bottom: 0.75rem; font-size: 1rem; }
        .privacy-notice p { color: #744210; font-size: 0.875rem; line-height: 1.5; }
        .loading { text-align: center; padding: 3rem 1rem; color: #4a5568; }
        .loading-spinner { width: 40px; height: 40px; border: 3px solid #e2e8f0; border-top: 3px solid #38a169; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 1rem; }
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        .no-notifications { text-align: center; padding: 3rem 1rem; color: #4a5568; }
        .no-notifications-icon { font-size: 3rem; margin-bottom: 1rem; opacity: 0.5; }
        .blockchain-badge { display: inline-flex; align-items: center; background: #38a169; color: white; padding: 0.25rem 0.5rem; border-radius: 12px; font-size: 0.75rem; font-weight: 500; margin-top: 0.5rem; }
        .blockchain-badge::before { content: '🔗'; margin-right: 0.25rem; }
    </style>
</head>
<body>
    <div id="root"></div>

    <script type="text/babel">
        const { useState, useEffect } = React;

        function DriverApp() {
            const [notifications, setNotifications] = useState([]);
            const [driverId] = useState('ext-driver-demo');
            const [loading, setLoading] = useState(true);
            const [error, setError] = useState(null);

            useEffect(() => {
                fetchNotifications();
                const interval = setInterval(fetchNotifications, 15000);
                return () => clearInterval(interval);
            }, []);

            const fetchNotifications = async () => {
                try {
                    console.log('Fetching notifications for driver:', driverId);
                    
                    // Fetch available parcels from warehouse instead of notifications
                    const response = await fetch('/api/warehouse/parcels');
                    
                    if (!response.ok) {
                        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                    }
                    
                    const data = await response.json();
                    console.log('Received warehouse parcels:', data);
                    
                    // Convert available parcels to notifications format
                    const availableParcels = (data.parcels || [])
                        .filter(parcel => parcel.status === 'AVAILABLE_FOR_LAST_MILE' || parcel.status === 'AVAILABLE')
                        .map(parcel => ({
                            id: \`parcel-\${parcel.id}\`,
                            parcelId: parcel.id,
                            trackingNumber: parcel.trackingNumber,
                            type: 'PICKUP_AVAILABLE',
                            createdAt: parcel.createdAt || new Date().toISOString(),
                            data: {
                                parcel: {
                                    trackingNumber: parcel.trackingNumber,
                                    deliveryLocation: {
                                        address: parcel.deliveryZone || 'Delivery Zone'
                                    },
                                    recipient: {
                                        name: 'Customer'
                                    },
                                    sender: {
                                        name: 'Warehouse'
                                    }
                                },
                                warehouseLocation: {
                                    address: 'Main Distribution Center, Bangalore'
                                },
                                deliveryZone: parcel.deliveryZone || 'Zone A',
                                estimatedDistance: 5.2,
                                estimatedTime: 25,
                                vehicleRequirement: '4W',
                                payoutEstimate: 45,
                                parcelCategory: parcel.sizeCategory || 'MEDIUM',
                                specialHandling: parcel.specialHandling || {},
                                algorithmScore: 85,
                                scoreBreakdown: {
                                    distance_score: 90,
                                    capacity_score: 85,
                                    trust_score: 92,
                                    zone_familiarity_score: 80,
                                    sla_feasibility_score: 88
                                },
                                matchRank: 1
                            }
                        }));
                    
                    console.log('Converted to notifications:', availableParcels);
                    setNotifications(availableParcels);
                    setLoading(false);
                    setError(null);
                } catch (err) {
                    console.error('Failed to fetch notifications:', err);
                    setError(\`Failed to connect to server: \${err.message}\`);
                    setLoading(false);
                }
            };

            const handleResponse = async (notificationId, response, notification) => {
                try {
                    console.log('Handling response:', response, 'for notification:', notification);
                    
                    if (response === 'ACCEPT') {
                        // Use warehouse parcel assignment API
                        const apiUrl = \`/api/warehouse/parcels/\${notification.parcelId}/assign\`;
                        const requestBody = {
                            driverId: driverId,
                            driverName: 'Demo External Driver',
                            location: { latitude: 12.9716, longitude: 77.5946 }
                        };

                        console.log('Assigning parcel via:', apiUrl, requestBody);

                        const res = await fetch(apiUrl, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(requestBody)
                        });

                        const responseData = await res.json();
                        console.log('Assignment response:', responseData);

                        if (res.ok && responseData.success) {
                            alert('✅ Parcel accepted successfully! You can now proceed to collect it.');
                            fetchNotifications(); // Refresh to remove accepted parcel
                        } else {
                            throw new Error(responseData.error || 'Failed to accept parcel');
                        }
                    } else {
                        // Handle escalation
                        alert('📞 Request escalated to dispatcher. They will contact you shortly.');
                    }
                } catch (err) {
                    console.error('Failed to respond to notification:', err);
                    alert(\`Failed to \${response.toLowerCase()} request: \${err.message}\`);
                }
            };

            return (
                <div className="mobile-container">
                    <header className="header">
                        <h1>🚛 Thuranth Driver</h1>
                        <p>Assistance & Delivery Management</p>
                    </header>

                    <div className="content">
                        <div className="privacy-notice">
                            <h3>🔒 Privacy & Autonomy Notice</h3>
                            <p>Navigation assistance is provided for convenience only. Route choice remains entirely with the driver and is never evaluated. We collect only minimal location data required for delivery confirmation.</p>
                        </div>

                        <div className="status-card">
                            <div className="status-header">👤 Driver Status</div>
                            <div className="status-details">
                                <div><strong>Driver ID:</strong> {driverId}</div>
                                <div><strong>Status:</strong> <span style={{color: '#38a169'}}>Active</span></div>
                                <div><strong>Current Location:</strong> Bangalore Central</div>
                                <div><strong>Shift:</strong> Day Shift (9 AM - 6 PM)</div>
                                <div><strong>Vehicle:</strong> KA-01-AB-1234 (4W)</div>
                            </div>
                        </div>

                        {error && (
                            <div style={{background: '#fed7d7', color: '#c53030', padding: '1rem', borderRadius: '8px', marginBottom: '1rem'}}>
                                {error}
                            </div>
                        )}

                        {loading ? (
                            <div className="loading">
                                <div className="loading-spinner"></div>
                                <div>Loading assistance requests...</div>
                            </div>
                        ) : notifications.length === 0 ? (
                            <div className="no-notifications">
                                <div className="no-notifications-icon">📭</div>
                                <div><strong>No New Assistance Requests</strong></div>
                                <div style={{marginTop: '0.5rem', fontSize: '0.875rem'}}>You'll be notified when new delivery assistance is needed</div>
                            </div>
                        ) : (
                            notifications.map(notification => (
                                <div key={notification.id} className="notification-card">
                                    <div className="notification-header">
                                        <span className="notification-type">
                                            {notification.type === 'PICKUP_AVAILABILITY' ? 'PICKUP AVAILABLE' : 'ASSISTANCE REQUEST'}
                                        </span>
                                        <span className="notification-time">
                                            {new Date(notification.createdAt).toLocaleTimeString()}
                                        </span>
                                    </div>
                                    <div className="notification-details">
                                        {notification.type === 'PICKUP_AVAILABILITY' ? (
                                            <>
                                                <div style={{marginBottom: '0.75rem'}}>
                                                    <strong>📍 Pickup:</strong> {notification.data?.warehouseLocation?.address}
                                                </div>
                                                <div style={{marginBottom: '0.75rem'}}>
                                                    <strong>🎯 Delivery Zone:</strong> {notification.data?.deliveryZone}
                                                </div>
                                                <div style={{marginBottom: '0.75rem'}}>
                                                    <strong>📏 Distance:</strong> ~{notification.data?.estimatedDistance?.toFixed(1)}km
                                                </div>
                                                <div style={{marginBottom: '0.75rem'}}>
                                                    <strong>⏱️ Estimated Time:</strong> {notification.data?.estimatedTime}min
                                                </div>
                                                <div style={{marginBottom: '0.75rem'}}>
                                                    <strong>🚛 Vehicle:</strong> {notification.data?.vehicleRequirement}
                                                </div>
                                                <div style={{marginBottom: '0.75rem'}}>
                                                    <strong>💰 Payout:</strong> ₹{notification.data?.payoutEstimate}
                                                </div>
                                                <div style={{marginBottom: '0.75rem'}}>
                                                    <strong>📦 Category:</strong> {notification.data?.parcelCategory}
                                                </div>
                                                {notification.data?.specialHandling && Object.values(notification.data.specialHandling).some(v => v) && (
                                                    <div style={{marginBottom: '0.75rem'}}>
                                                        <strong>⚠️ Special:</strong> {Object.entries(notification.data.specialHandling).filter(([k,v]) => v).map(([k]) => k).join(', ')}
                                                    </div>
                                                )}
                                                {notification.data?.algorithmScore && (
                                                    <div style={{marginBottom: '0.75rem', padding: '0.75rem', background: '#f0fff4', borderRadius: '8px', border: '1px solid #9ae6b4'}}>
                                                        <div style={{marginBottom: '0.5rem'}}>
                                                            <strong>🎯 Algorithm Match Score:</strong> <span style={{color: '#38a169', fontWeight: 'bold'}}>{notification.data.algorithmScore}/100</span>
                                                        </div>
                                                        <div style={{fontSize: '0.75rem', color: '#2d3748'}}>
                                                            <div>Distance: {notification.data.scoreBreakdown?.distance_score}/100</div>
                                                            <div>Capacity: {notification.data.scoreBreakdown?.capacity_score}/100</div>
                                                            <div>Trust: {notification.data.scoreBreakdown?.trust_score}/100</div>
                                                            <div>Zone Familiarity: {notification.data.scoreBreakdown?.zone_familiarity_score}/100</div>
                                                            <div>SLA Feasibility: {notification.data.scoreBreakdown?.sla_feasibility_score}/100</div>
                                                        </div>
                                                        <div style={{fontSize: '0.75rem', color: '#4a5568', marginTop: '0.5rem', fontStyle: 'italic'}}>
                                                            Rank #{notification.data.matchRank} of selected drivers
                                                        </div>
                                                    </div>
                                                )}
                                            </>
                                        ) : (
                                            <>
                                                <div style={{marginBottom: '0.75rem'}}>
                                                    <strong>📦 Parcel:</strong> {notification.data?.parcel?.trackingNumber}
                                                </div>
                                                <div style={{marginBottom: '0.75rem'}}>
                                                    <strong>📍 Destination:</strong> {notification.data?.parcel?.deliveryLocation?.address}
                                                </div>
                                                <div style={{marginBottom: '0.75rem'}}>
                                                    <strong>⏱️ Impact:</strong> +{notification.data?.estimatedImpact?.additionalTime}min, +{notification.data?.estimatedImpact?.additionalDistance}km
                                                </div>
                                                <div style={{marginBottom: '0.75rem'}}>
                                                    <strong>🏢 Delivering for:</strong> {notification.data?.parcel?.sender?.name}
                                                </div>
                                                <div style={{marginBottom: '0.75rem'}}>
                                                    <strong>👤 Recipient:</strong> {notification.data?.parcel?.recipient?.name}
                                                </div>
                                            </>
                                        )}
                                        <div className="blockchain-badge">
                                            Blockchain Verified
                                        </div>
                                    </div>
                                    <div className="notification-actions">
                                        <button 
                                            className="btn btn-accept"
                                            onClick={() => handleResponse(notification.id, 'ACCEPT', notification)}
                                        >
                                            ✅ Accept
                                        </button>
                                        <button 
                                            className="btn btn-escalate"
                                            onClick={() => handleResponse(notification.id, 'ESCALATE', notification)}
                                        >
                                            📞 Call Dispatcher
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}

                        <div style={{marginTop: '2rem', padding: '1.25rem', background: 'linear-gradient(135deg, #f7fafc, #edf2f7)', borderRadius: '12px', border: '1px solid #e2e8f0'}}>
                            <h3 style={{marginBottom: '0.75rem', color: '#2d3748'}}>🗺️ Navigation Assistance</h3>
                            <p style={{fontSize: '0.875rem', color: '#4a5568', marginBottom: '1rem', lineHeight: '1.5'}}>
                                When you accept a delivery, you'll have these navigation options:
                            </p>
                            <ul style={{fontSize: '0.875rem', color: '#4a5568', paddingLeft: '1.25rem', lineHeight: '1.6'}}>
                                <li style={{marginBottom: '0.5rem'}}>📱 View map preview in app</li>
                                <li style={{marginBottom: '0.5rem'}}>🗺️ Open in Google Maps (recommended)</li>
                                <li style={{marginBottom: '0.5rem'}}>🧭 Use your preferred navigation app</li>
                            </ul>
                            <div style={{fontSize: '0.75rem', color: '#744210', marginTop: '1rem', fontStyle: 'italic', background: '#fef5e7', padding: '0.75rem', borderRadius: '8px'}}>
                                <strong>Remember:</strong> Navigation is optional. You may choose your own route. Your route choices are never monitored or evaluated.
                            </div>
                        </div>

                        <div style={{marginTop: '1rem', padding: '1rem', background: '#e6fffa', borderRadius: '8px', textAlign: 'center'}}>
                            <div style={{fontSize: '0.875rem', color: '#2d3748'}}>
                                <strong>🔄 Auto-refresh:</strong> Every 15 seconds
                            </div>
                            <div style={{fontSize: '0.75rem', color: '#4a5568', marginTop: '0.25rem'}}>
                                Last updated: {new Date().toLocaleTimeString()}
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

        const root = ReactDOM.createRoot(document.getElementById('root'));
        root.render(<DriverApp />);
    </script>
</body>
</html>
  `);
});

app.listen(PORT, () => {
  console.log(`🚛 Thuranth Driver Mobile App running on http://localhost:${PORT}`);
});