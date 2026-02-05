const express = require('express');
const path = require('path');

const app = express();
const PORT = 19006;

app.use(express.static('public'));
app.use(express.json());

// API proxy endpoints (keeping existing ones)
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

// Proxy warehouse endpoints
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
    <title>Thuranth Driver - Mobile Dashboard</title>
    <script src="https://unpkg.com/react@18/umd/react.development.js"></script>
    <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
    <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
    <script src="https://maps.googleapis.com/maps/api/js?key=AIzaSyBjsINSEeWNGtKoTaJXVvSutJTEVBNFdws&libraries=places"></script>
    <script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet">
    <script>
        tailwind.config = {
            darkMode: "class",
            theme: {
                extend: {
                    colors: {
                        "primary": "#11d462",
                        "primary-dark": "#0ea64d",
                        "background-light": "#f6f8f7",
                        "background-dark": "#102218",
                        "text-main": "#0d1b13",
                        "text-secondary": "#4c9a6c",
                        "input-border": "#cfe7d9",
                        "emerald-accent": "#10B981",
                        "purple-deep": "#581c87",
                        "surface-light": "#ffffff",
                        "surface-dark": "#1a3324",
                    },
                    fontFamily: {
                        "display": ["Inter", "sans-serif"]
                    },
                    borderRadius: {"DEFAULT": "0.5rem", "lg": "1rem", "xl": "1.5rem", "full": "9999px"},
                },
            },
        }
    </script>
    <style>
        .material-symbols-outlined {
            font-variation-settings: 'FILL' 1, 'wght' 600, 'GRAD' 0, 'opsz' 24;
        }
        
        @keyframes pulse-ring {
            0% { transform: scale(0.8); opacity: 0.5; }
            100% { transform: scale(1.3); opacity: 0; }
        }
        
        .pulse-ring::before {
            content: '';
            position: absolute;
            top: 0; left: 0; right: 0; bottom: 0;
            border-radius: 50%;
            border: 2px solid #8B5CF6;
            animation: pulse-ring 2s cubic-bezier(0.215, 0.61, 0.355, 1) infinite;
        }
        
        .pulse-ring::after {
            content: '';
            position: absolute;
            top: -10px; left: -10px; right: -10px; bottom: -10px;
            border-radius: 50%;
            border: 2px solid #6D28D9;
            animation: pulse-ring 2s cubic-bezier(0.215, 0.61, 0.355, 1) infinite;
            animation-delay: 0.5s;
        }
        
        body { 
            font-family: 'Inter', sans-serif; 
            background: #f6f8f7;
            min-height: 100vh;
        }
        
        .mobile-container { 
            max-width: 414px; 
            margin: 0 auto; 
            background: white; 
            min-height: 100vh; 
            box-shadow: 0 0 30px rgba(0,0,0,0.1);
            position: relative;
        }
    </style>
</head>
<body class="bg-background-light min-h-screen font-display">
    <div id="root"></div>

    <script type="text/babel">
        const { useState, useEffect } = React;

        // Available driver credentials
        const DRIVER_CREDENTIALS = {
            internal: [
                { email: 'rajesh.kumar@thuranth.com', password: 'driver123', name: 'Rajesh Kumar', type: 'Internal Fleet' },
                { email: 'pradeep.nair@thuranth.com', password: 'driver123', name: 'Pradeep Nair', type: 'Internal Fleet' }
            ],
            external: [
                { email: 'external1@partner.com', password: 'external123', name: 'External Driver 1', type: 'External Partner' },
                { email: 'external2@partner.com', password: 'external123', name: 'External Driver 2', type: 'External Partner' },
                { email: 'external3@partner.com', password: 'external123', name: 'External Driver 3', type: 'External Partner' }
            ]
        };

        // Login Screen Component - Based on driver_login_1 design
        function LoginScreen({ onLogin }) {
            const [email, setEmail] = useState('');
            const [password, setPassword] = useState('');
            const [driverType, setDriverType] = useState('internal');
            const [loading, setLoading] = useState(false);
            const [error, setError] = useState('');
            const [showPassword, setShowPassword] = useState(false);

            const handleLogin = async (e) => {
                e.preventDefault();
                setLoading(true);
                setError('');

                try {
                    const response = await fetch('/api/driver/login', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ email, password })
                    });

                    const data = await response.json();

                    if (data.success) {
                        localStorage.setItem('driver_token', data.token);
                        localStorage.setItem('driver_data', JSON.stringify(data.driver));
                        onLogin(data.driver);
                    } else {
                        setError(data.error || 'Login failed');
                    }
                } catch (err) {
                    setError('Network error. Please try again.');
                }

                setLoading(false);
            };

            const quickLogin = (credentials) => {
                setEmail(credentials.email);
                setPassword(credentials.password);
            };

            return (
                <div className="bg-background-light min-h-screen font-display flex flex-col items-center justify-center p-4">
                    <main className="w-full max-w-[400px] flex flex-col gap-6">
                        {/* Logo Section */}
                        <div className="flex flex-col items-center justify-center pt-8 pb-4">
                            <div className="w-24 h-24 rounded-2xl bg-primary/10 flex items-center justify-center mb-4 shadow-sm border border-primary/20">
                                <span className="material-symbols-outlined text-[48px] text-primary">local_shipping</span>
                            </div>
                            <h1 className="text-text-main text-3xl font-extrabold tracking-tight text-center">Driver Login</h1>
                            <p className="text-text-secondary text-sm font-medium mt-2 text-center">Welcome back! Please enter your details.</p>
                        </div>

                        {error && (
                            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm">
                                {error}
                            </div>
                        )}

                        {/* Form Section */}
                        <form className="flex flex-col gap-5 w-full" onSubmit={handleLogin}>
                            {/* Driver ID Field */}
                            <label className="flex flex-col gap-2">
                                <span className="text-text-main text-sm font-semibold ml-1">Driver ID</span>
                                <div className="relative">
                                    <input 
                                        className="form-input w-full rounded-xl border-input-border bg-white focus:border-primary focus:ring-primary h-14 pl-4 pr-4 text-base placeholder:text-text-secondary/70 transition-colors shadow-sm" 
                                        placeholder="Enter your ID" 
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                    />
                                </div>
                            </label>

                            {/* Password Field */}
                            <label className="flex flex-col gap-2">
                                <span className="text-text-main text-sm font-semibold ml-1">Password</span>
                                <div className="relative flex items-center">
                                    <input 
                                        className="form-input w-full rounded-xl border-input-border bg-white focus:border-primary focus:ring-primary h-14 pl-4 pr-12 text-base placeholder:text-text-secondary/70 transition-colors shadow-sm" 
                                        placeholder="Enter your password" 
                                        type={showPassword ? "text" : "password"}
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                    />
                                    <button 
                                        className="absolute right-4 text-text-secondary hover:text-primary transition-colors flex items-center justify-center" 
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                    >
                                        <span className="material-symbols-outlined text-[24px]">
                                            {showPassword ? 'visibility' : 'visibility_off'}
                                        </span>
                                    </button>
                                </div>
                            </label>

                            {/* Forgot Password Link */}
                            <div className="flex justify-end">
                                <a className="text-sm font-semibold text-primary hover:text-primary-dark transition-colors" href="#">
                                    Forgot Password?
                                </a>
                            </div>

                            {/* Sign In Button */}
                            <button 
                                className="w-full bg-primary hover:bg-primary-dark text-white font-bold h-14 rounded-xl text-lg shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 mt-2"
                                type="submit"
                                disabled={loading}
                            >
                                <span>{loading ? 'Signing In...' : 'Sign In'}</span>
                                <span className="material-symbols-outlined text-[20px]">login</span>
                            </button>
                        </form>

                        {/* Spacer / Divider */}
                        <div className="relative py-4">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-gray-200"></div>
                            </div>
                            <div className="relative flex justify-center text-sm">
                                <span className="px-2 bg-background-light text-text-secondary">Or</span>
                            </div>
                        </div>

                        {/* Register Button */}
                        <button className="w-full bg-white border-2 border-input-border text-text-main font-bold h-14 rounded-xl text-base transition-all hover:border-primary hover:text-primary active:scale-[0.98]">
                            Register New Account
                        </button>

                        {/* Quick Login Demo */}
                        <div style={{marginTop: '1.5rem'}}>
                            <p style={{fontSize: '0.75rem', color: '#4c9a6c', marginBottom: '0.75rem', textAlign: 'center'}}>
                                Quick Login (Demo):
                            </p>
                            <div style={{display: 'flex', flexDirection: 'column', gap: '0.5rem'}}>
                                {DRIVER_CREDENTIALS[driverType].map((cred, index) => (
                                    <button
                                        key={index}
                                        type="button"
                                        onClick={() => quickLogin(cred)}
                                        className="p-2 bg-gray-50 border border-gray-200 rounded-lg text-xs cursor-pointer hover:bg-gray-100 transition-colors"
                                    >
                                        {cred.name} ({cred.email})
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Outdoor Readability Helper */}
                        <div className="mt-8 flex justify-center items-center gap-2 text-text-secondary opacity-60">
                            <span className="material-symbols-outlined text-[18px]">sunny</span>
                            <span className="text-xs font-medium">High contrast mode enabled</span>
                        </div>
                    </main>
                </div>
            );
        }

        // Notification Card Component - Based on new_delivery_notification design
        function NotificationCard({ notification, onAccept, onEscalate, processing }) {
            return (
                <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col mb-6">
                    <div className="pt-16 pb-2 px-8 bg-white">
                        <h1 className="text-[52px] leading-none font-black text-purple-deep tracking-tighter mb-1">
                            +15 min
                        </h1>
                        <p className="text-[34px] font-bold text-purple-deep/50 tracking-tight">
                            +2.4 km
                        </p>
                    </div>
                    
                    <div className="flex-1 px-8 pt-8 overflow-y-auto pb-44">
                        <div className="flex flex-col gap-1 mb-8">
                            <div className="flex items-center gap-2 mb-1">
                                <span className="material-symbols-outlined text-gray-400 text-lg">storefront</span>
                                <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Pickup</span>
                            </div>
                            <p className="text-3xl font-extrabold text-gray-900 leading-none tracking-tight">
                                {notification.parcelDetails?.pickupLocation || 'Warehouse'}
                            </p>
                            <p className="text-base text-gray-500 font-medium mt-1">
                                {notification.parcelDetails?.pickupAddress || 'Pickup Location'}
                            </p>
                            <div className="flex gap-2 mt-2">
                                <span className="px-2.5 py-1 bg-gray-100 rounded-md text-[11px] font-bold text-gray-500 uppercase tracking-wide">
                                    {notification.parcelDetails?.sizeCategory || 'Package'}
                                </span>
                            </div>
                        </div>
                        
                        <div className="w-full h-[2px] bg-emerald-500/20 rounded-full mb-8">
                            <div className="w-1/4 h-full bg-emerald-500 rounded-full"></div>
                        </div>
                        
                        <div className="flex flex-col gap-1 mb-10">
                            <div className="flex items-center gap-2 mb-1">
                                <span className="material-symbols-outlined text-gray-400 text-lg">location_on</span>
                                <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Drop-off</span>
                            </div>
                            <p className="text-3xl font-extrabold text-gray-900 leading-none tracking-tight">
                                {notification.parcelDetails?.deliveryZone || 'Delivery Zone'}
                            </p>
                            <p className="text-base text-gray-500 font-medium mt-1">
                                Address revealed after acceptance
                            </p>
                        </div>
                        
                        <div className="bg-gray-50 border border-gray-100 rounded-2xl p-5 flex items-center justify-between gap-4">
                            <div>
                                <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Est. Earnings</p>
                                <p className="text-2xl font-bold text-emerald-600">₹45.00</p>
                            </div>
                            <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                                <span className="material-symbols-outlined text-2xl">payments</span>
                            </div>
                        </div>
                    </div>
                    
                    <div className="absolute bottom-0 left-0 w-full h-48 bg-gradient-to-t from-white via-white/95 to-transparent pointer-events-none z-20"></div>
                    
                    <div className="absolute bottom-10 left-0 w-full px-8 z-30 flex items-end justify-center gap-10">
                        <div className="flex flex-col items-center gap-3">
                            <button 
                                className="w-16 h-16 rounded-full bg-purple-deep text-white shadow-lg shadow-purple-900/10 active:scale-90 transition-all hover:bg-purple-800 flex items-center justify-center hover:shadow-xl"
                                onClick={() => onEscalate(notification.parcelId)}
                                disabled={processing}
                            >
                                <span className="material-symbols-outlined text-3xl">close</span>
                            </button>
                            <span className="text-xs font-bold text-purple-deep uppercase tracking-wider">Escalate</span>
                        </div>
                        
                        <div className="flex flex-col items-center gap-3 -mb-2">
                            <div className="relative flex items-center justify-center">
                                <svg className="absolute w-28 h-28 -rotate-90">
                                    <circle cx="56" cy="56" fill="none" r="54" stroke="#e5e7eb" strokeWidth="3"></circle>
                                    <circle cx="56" cy="56" fill="none" r="54" stroke="#10b981" strokeDasharray="339" strokeDashoffset="80" strokeLinecap="round" strokeWidth="3"></circle>
                                </svg>
                                <button 
                                    className="w-24 h-24 rounded-full bg-emerald-500 text-white shadow-xl shadow-emerald-500/30 active:scale-95 transition-all hover:bg-emerald-400 flex items-center justify-center hover:shadow-2xl hover:shadow-emerald-500/40"
                                    onClick={() => onAccept(notification.parcelId)}
                                    disabled={processing}
                                >
                                    <span className="material-symbols-outlined text-5xl">check</span>
                                </button>
                            </div>
                            <span className="text-sm font-bold text-emerald-600 uppercase tracking-wider">Accept</span>
                        </div>
                    </div>
                    
                    <div className="absolute bottom-52 right-6 z-30">
                        <button className="w-12 h-12 rounded-2xl bg-white text-purple-deep shadow-lg border border-purple-50 flex items-center justify-center hover:scale-110 transition-transform">
                            <span className="material-symbols-outlined">smart_toy</span>
                        </button>
                    </div>
                </div>
            );
        }

        // Driver Profile Component - Based on driver_profile design
        function DriverProfile({ driver, onBack, onLogout }) {
            return (
                <div className="bg-background-light font-display min-h-screen flex flex-col items-center">
                    <div className="relative w-full max-w-md mx-auto flex flex-col min-h-screen overflow-hidden bg-background-light">
                        {/* Top App Bar */}
                        <div className="flex items-center px-4 py-3 justify-between sticky top-0 z-10 bg-background-light/90 backdrop-blur-md">
                            <div 
                                className="flex size-10 shrink-0 items-center justify-center rounded-full active:bg-black/5 cursor-pointer transition-colors"
                                onClick={onBack}
                            >
                                <span className="material-symbols-outlined text-text-main text-[24px]">arrow_back</span>
                            </div>
                            <h2 className="text-text-main text-lg font-bold leading-tight tracking-[-0.015em]">Driver Profile</h2>
                            <div className="size-10 shrink-0"></div>
                        </div>

                        {/* Profile Header */}
                        <div className="flex flex-col items-center pt-4 pb-6 px-4">
                            <div className="relative mb-4">
                                <div className="bg-center bg-no-repeat bg-cover rounded-full h-32 w-32 shadow-lg ring-4 ring-primary/20 bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center">
                                    <span className="material-symbols-outlined text-white text-6xl">person</span>
                                </div>
                                <div className="absolute bottom-1 right-1 bg-primary text-background-dark rounded-full p-1.5 border-4 border-background-light shadow-sm">
                                    <span className="material-symbols-outlined text-[16px] font-bold block">check</span>
                                </div>
                            </div>
                            <h1 className="text-text-main text-2xl font-bold leading-tight mb-1 text-center">
                                {driver.firstName || driver.name || 'Driver'}
                            </h1>
                            <p className="text-text-secondary text-sm font-medium text-center bg-primary/10 px-3 py-1 rounded-full">
                                ID: #{driver.id || '8839-L'}
                            </p>
                        </div>

                        {/* Stats Section */}
                        <div className="px-4 pb-6 w-full">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="flex flex-col gap-2 rounded-2xl p-5 bg-surface-light shadow-sm border border-gray-100">
                                    <div className="flex items-center gap-2 text-text-secondary mb-1">
                                        <span className="material-symbols-outlined text-[20px]">local_shipping</span>
                                        <span className="text-xs font-semibold uppercase tracking-wider">Completed</span>
                                    </div>
                                    <p className="text-text-main text-3xl font-extrabold leading-none">1,248</p>
                                    <p className="text-xs text-gray-500 mt-1">Total Deliveries</p>
                                </div>
                                <div className="flex flex-col gap-2 rounded-2xl p-5 bg-surface-light shadow-sm border border-gray-100">
                                    <div className="flex items-center gap-2 text-purple-deep mb-1">
                                        <span className="material-symbols-outlined text-[20px]">trending_up</span>
                                        <span className="text-xs font-semibold uppercase tracking-wider">Efficiency</span>
                                    </div>
                                    <p className="text-text-main text-3xl font-extrabold leading-none">98%</p>
                                    <p className="text-xs text-gray-500 mt-1">Top 5% of drivers</p>
                                </div>
                            </div>
                        </div>

                        {/* Menu List */}
                        <div className="flex flex-col px-4 gap-3 pb-8 flex-1">
                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-2 mb-1">Account & Settings</p>
                            
                            {/* Vehicle Info */}
                            <button className="flex items-center gap-4 p-4 rounded-xl bg-surface-light active:scale-[0.99] transition-transform shadow-sm border border-gray-100 w-full text-left group">
                                <div className="flex items-center justify-center rounded-lg bg-primary/10 text-primary-dark shrink-0 size-12 group-hover:bg-primary group-hover:text-background-dark transition-colors">
                                    <span className="material-symbols-outlined text-[24px]">directions_car</span>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-text-main text-base font-semibold truncate">Vehicle Information</p>
                                    <p className="text-sm text-gray-500 truncate">
                                        {driver.vehicleId || 'Ford Transit Connect • XJ-92-KL'}
                                    </p>
                                </div>
                                <span className="material-symbols-outlined text-gray-400">chevron_right</span>
                            </button>

                            {/* App Settings */}
                            <button className="flex items-center gap-4 p-4 rounded-xl bg-surface-light active:scale-[0.99] transition-transform shadow-sm border border-gray-100 w-full text-left group">
                                <div className="flex items-center justify-center rounded-lg bg-purple-deep/10 text-purple-deep shrink-0 size-12 group-hover:bg-purple-deep group-hover:text-white transition-colors">
                                    <span className="material-symbols-outlined text-[24px]">settings</span>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-text-main text-base font-semibold truncate">App Settings</p>
                                    <p className="text-sm text-gray-500 truncate">Notifications, Navigation preferences</p>
                                </div>
                                <span className="material-symbols-outlined text-gray-400">chevron_right</span>
                            </button>

                            {/* Help & Support */}
                            <button className="flex items-center gap-4 p-4 rounded-xl bg-surface-light active:scale-[0.99] transition-transform shadow-sm border border-gray-100 w-full text-left group">
                                <div className="flex items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 shrink-0 size-12 group-hover:bg-blue-500 group-hover:text-white transition-colors">
                                    <span className="material-symbols-outlined text-[24px]">support_agent</span>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-text-main text-base font-semibold truncate">Help & Support</p>
                                    <p className="text-sm text-gray-500 truncate">FAQs, Contact Dispatch</p>
                                </div>
                                <span className="material-symbols-outlined text-gray-400">chevron_right</span>
                            </button>

                            <div className="h-4"></div>

                            {/* Logout */}
                            <button 
                                className="flex items-center justify-center gap-2 p-4 rounded-xl border border-red-200 text-red-600 bg-red-50 active:bg-red-100 w-full mt-auto font-semibold transition-colors"
                                onClick={onLogout}
                            >
                                <span className="material-symbols-outlined text-[20px]">logout</span>
                                Logout
                            </button>
                            
                            <div className="text-center text-xs text-gray-400 py-4">
                                Driver App v4.2.0 (Build 8392)
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

        // AI Support Assistant Component - Based on ai_support_assistant design
        function AISupport({ onBack }) {
            const [messages, setMessages] = useState([
                {
                    id: 1,
                    type: 'ai',
                    text: 'Hello! I noticed heavy traffic on Route 4. Would you like me to find a faster alternative?',
                    timestamp: new Date()
                },
                {
                    id: 2,
                    type: 'user',
                    text: 'Yes, please check for routes avoiding the construction zone.',
                    timestamp: new Date()
                },
                {
                    id: 3,
                    type: 'ai',
                    text: 'Checking... I found a route via Pine St. that saves 8 minutes. Rerouting now.',
                    timestamp: new Date(),
                    hasMap: true
                }
            ]);
            const [inputText, setInputText] = useState('');

            const quickReplies = [
                'Where is my next stop?',
                'Report Delay',
                'Call Support'
            ];

            return (
                <div className="bg-background-light font-display h-screen flex flex-col overflow-hidden text-text-main">
                    {/* Top App Bar */}
                    <header className="flex items-center bg-background-light p-4 pb-2 justify-between shrink-0 z-10 shadow-sm border-b border-gray-100">
                        <button 
                            className="text-text-main flex size-12 shrink-0 items-center justify-center rounded-full hover:bg-gray-200 transition-colors"
                            onClick={onBack}
                        >
                            <span className="material-symbols-outlined text-[24px]">arrow_back</span>
                        </button>
                        <h2 className="text-text-main text-lg font-bold leading-tight tracking-[-0.015em] flex-1 text-center pr-12">Support Assistant</h2>
                    </header>

                    {/* Chat Container */}
                    <main className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 bg-background-light scroll-smooth">
                        {/* Timestamp */}
                        <div className="flex justify-center my-2">
                            <span className="text-xs font-medium text-gray-500 bg-gray-200 px-3 py-1 rounded-full">Today, 10:23 AM</span>
                        </div>

                        {messages.map((message) => (
                            <div key={message.id} className={\`flex items-end gap-3 w-full \${message.type === 'user' ? 'justify-end' : ''}\`}>
                                {message.type === 'ai' && (
                                    <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-full w-10 h-10 shrink-0 border border-gray-200 shadow-sm flex items-center justify-center">
                                        <span className="material-symbols-outlined text-white text-[20px]">smart_toy</span>
                                    </div>
                                )}
                                
                                <div className={\`flex flex-1 flex-col gap-1 items-\${message.type === 'user' ? 'end' : 'start'} max-w-[85%]\`}>
                                    <p className={\`text-text-secondary text-[13px] font-medium leading-normal \${message.type === 'user' ? 'mr-1 text-right' : 'ml-1'}\`}>
                                        {message.type === 'user' ? 'You' : 'AI Assistant'}
                                    </p>
                                    <div className={\`text-base font-normal leading-normal rounded-xl \${message.type === 'user' ? 'rounded-br-sm bg-emerald-accent text-white' : 'rounded-bl-sm bg-gray-100 text-text-main'} px-4 py-3 shadow-sm\`}>
                                        {message.text}
                                    </div>
                                    
                                    {message.hasMap && (
                                        <div className="mt-1 w-full max-w-[280px] rounded-xl overflow-hidden shadow-md border border-gray-100">
                                            <div className="h-32 w-full bg-gray-300 relative flex items-center justify-center">
                                                <span className="material-symbols-outlined text-white text-4xl drop-shadow-lg">navigation</span>
                                            </div>
                                            <div className="bg-white p-3 flex justify-between items-center">
                                                <div>
                                                    <p className="text-sm font-bold text-text-main">New Route</p>
                                                    <p className="text-xs text-green-600 font-medium">-8 mins faster</p>
                                                </div>
                                                <button className="bg-emerald-accent text-white px-3 py-1.5 text-xs font-bold rounded-lg">Start</button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                
                                {message.type === 'user' && (
                                    <div className="bg-gradient-to-br from-primary to-primary-dark rounded-full w-10 h-10 shrink-0 border border-gray-200 shadow-sm flex items-center justify-center">
                                        <span className="material-symbols-outlined text-white text-[20px]">person</span>
                                    </div>
                                )}
                            </div>
                        ))}
                        
                        <div className="h-4 shrink-0"></div>
                    </main>

                    {/* Input Area */}
                    <div className="bg-background-light shrink-0 flex flex-col pb-6 pt-2 border-t border-gray-100 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-20">
                        {/* Quick Reply Chips */}
                        <div className="flex gap-2 px-4 py-3 overflow-x-auto">
                            {quickReplies.map((reply, index) => (
                                <button 
                                    key={index}
                                    className="flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-full border border-gray-200 bg-white hover:bg-gray-50 px-4 transition-colors shadow-sm"
                                >
                                    <span className="text-text-main text-sm font-medium leading-normal whitespace-nowrap">{reply}</span>
                                </button>
                            ))}
                        </div>

                        {/* Voice Interaction Area */}
                        <div className="flex flex-col items-center justify-center px-4 pt-2 pb-2 gap-4">
                            {/* Text Input */}
                            <div className="w-full relative flex items-center">
                                <input 
                                    className="w-full bg-white text-text-main rounded-full border-0 py-3 pl-4 pr-12 ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-primary shadow-sm placeholder:text-gray-400" 
                                    placeholder="Type a message..." 
                                    type="text"
                                    value={inputText}
                                    onChange={(e) => setInputText(e.target.value)}
                                />
                                <button className="absolute right-2 p-2 text-primary hover:bg-primary/10 rounded-full transition-colors">
                                    <span className="material-symbols-outlined">send</span>
                                </button>
                            </div>

                            {/* Hold to Speak Button */}
                            <div className="relative w-full flex justify-center items-center mt-2 group">
                                <div className="absolute w-20 h-20 bg-primary/20 rounded-full animate-ping opacity-0 group-active:opacity-100"></div>
                                <div className="absolute w-24 h-24 bg-primary/10 rounded-full animate-ping delay-75 opacity-0 group-active:opacity-100"></div>
                                <button className="relative flex items-center justify-center gap-3 bg-text-main text-white h-16 w-full max-w-xs rounded-full shadow-lg active:scale-95 transition-transform duration-100">
                                    <div className="flex items-center gap-2">
                                        <span className="material-symbols-outlined text-[28px]">mic</span>
                                        <span className="text-lg font-bold">Hold to Speak</span>
                                    </div>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

        // Main Dashboard Component - Enhanced with new design elements
        function Dashboard({ driver, onLogout }) {
            const [notifications, setNotifications] = useState([]);
            const [driverStatus, setDriverStatus] = useState(null);
            const [loading, setLoading] = useState(true);
            const [error, setError] = useState('');
            const [success, setSuccess] = useState('');
            const [currentView, setCurrentView] = useState('dashboard'); // dashboard, profile, ai-support
            const [processingNotifications, setProcessingNotifications] = useState(new Set());

            useEffect(() => {
                fetchData();
                const interval = setInterval(fetchData, 15000);
                return () => clearInterval(interval);
            }, []);

            const fetchData = async () => {
                try {
                    // Fetch available parcels from warehouse
                    const parcelsResponse = await fetch('/api/warehouse/parcels');
                    const parcelsData = await parcelsResponse.json();
                    if (parcelsData.success) {
                        // Filter only available parcels (not assigned to anyone)
                        const availableParcels = (parcelsData.parcels || [])
                            .filter(parcel => parcel.status === 'AVAILABLE_FOR_LAST_MILE' || parcel.status === 'AVAILABLE')
                            .map(parcel => ({
                                id: parcel.id,
                                parcelId: parcel.id,
                                trackingNumber: parcel.trackingNumber,
                                type: 'PICKUP_AVAILABLE',
                                title: 'Parcel Available for Pickup',
                                message: \`Parcel \${parcel.trackingNumber} is available for pickup\`,
                                parcelDetails: {
                                    sizeCategory: parcel.sizeCategory,
                                    weight: parcel.weight,
                                    slaDeadline: parcel.slaDeadline,
                                    specialHandling: parcel.specialHandling,
                                    deliveryZone: 'Zone A',
                                    pickupLocation: 'Warehouse',
                                    pickupAddress: 'Main Distribution Center'
                                },
                                createdAt: parcel.createdAt,
                                status: 'PENDING',
                                algorithmScore: parcel.algorithmResults ? {
                                    totalScore: parcel.algorithmResults.confidence || 0.85,
                                    breakdown: {
                                        capacityCheck: { value: 75, status: 'PASS', message: 'Sufficient capacity' },
                                        slaCheck: { value: 95, status: 'PASS', message: 'SLA compliant' },
                                        deviationCheck: { value: 25, status: 'PASS', message: 'Acceptable distance' },
                                        trustScoreCheck: { value: 92, status: 'PASS', message: 'High trust score' }
                                    }
                                } : null
                            }));
                        setNotifications(availableParcels);
                    }

                    // Fetch driver status
                    const statusResponse = await fetch(\`/api/driver/\${driver.id}/status\`);
                    const statusData = await statusResponse.json();
                    if (statusData.success) {
                        setDriverStatus(statusData.status);
                    }

                    setLoading(false);
                } catch (err) {
                    setError('Failed to fetch data');
                    setLoading(false);
                }
            };

            const toggleStatus = async () => {
                const newStatus = driverStatus?.isOnDuty ? 'OFF_DUTY' : 'ON_DUTY';
                
                try {
                    const response = await fetch(\`/api/driver/\${driver.id}/status\`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ status: newStatus })
                    });

                    if (response.ok) {
                        fetchData();
                        setSuccess(\`Status updated to \${newStatus === 'ON_DUTY' ? 'On Duty' : 'Off Duty'}\`);
                        setTimeout(() => setSuccess(''), 3000);
                    }
                } catch (err) {
                    setError('Failed to update status');
                }
            };

            const handleNotificationResponse = async (parcelId, response) => {
                // Prevent multiple requests for the same parcel
                if (processingNotifications.has(parcelId)) {
                    console.log(\`Already processing parcel \${parcelId}, ignoring duplicate request\`);
                    return;
                }

                try {
                    setError('');
                    setLoading(true);
                    
                    // Mark this parcel as being processed
                    setProcessingNotifications(prev => new Set([...prev, parcelId]));
                    
                    console.log(\`Responding to parcel \${parcelId} with \${response}\`);
                    
                    if (response === 'ACCEPT') {
                        // Accept the parcel directly
                        const apiResponse = await fetch(\`/api/warehouse/parcels/\${parcelId}/assign\`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ 
                                driverId: driver.id,
                                driverName: driver.name || 'Driver'
                            })
                        });

                        const responseData = await apiResponse.json();
                        console.log('API Response:', responseData);

                        if (responseData.success) {
                            setSuccess(\`✅ Parcel accepted! You can now proceed to collect it. The exact delivery address will be provided shortly.\`);
                            
                            // Show detailed address after acceptance
                            setTimeout(() => {
                                setSuccess(prev => prev + \`\\n\\n📍 Delivery Address: [Address will be provided by dispatcher]\`);
                            }, 2000);
                            
                            setTimeout(() => setSuccess(''), 8000);
                            
                            // Refresh data immediately
                            await fetchData();
                        } else {
                            throw new Error(responseData.error || 'Failed to accept parcel');
                        }
                    } else {
                        // Escalate to dispatcher
                        setSuccess(\`📞 Request escalated to dispatcher. They will contact you shortly.\`);
                        setTimeout(() => setSuccess(''), 8000);
                    }
                } catch (err) {
                    console.error('Error responding to parcel:', err);
                    
                    // Only show error if it's not a "already assigned" error from duplicate requests
                    if (!err.message.includes('already assigned') && !err.message.includes('not available')) {
                        setError(\`Failed to \${response.toLowerCase()} request: \${err.message}\`);
                        setTimeout(() => setError(''), 5000);
                    } else {
                        console.log('Ignoring duplicate request error - parcel was already processed');
                    }
                } finally {
                    setLoading(false);
                    // Remove from processing set after a delay to prevent rapid re-clicking
                    setTimeout(() => {
                        setProcessingNotifications(prev => {
                            const newSet = new Set(prev);
                            newSet.delete(parcelId);
                            return newSet;
                        });
                    }, 2000);
                }
            };

            // Handle view navigation
            if (currentView === 'profile') {
                return (
                    <DriverProfile 
                        driver={driver} 
                        onBack={() => setCurrentView('dashboard')}
                        onLogout={onLogout}
                    />
                );
            }

            if (currentView === 'ai-support') {
                return (
                    <AISupport 
                        onBack={() => setCurrentView('dashboard')}
                    />
                );
            }

            return (
                <div className="bg-background-light min-h-screen font-display">
                    <div className="relative w-full max-w-md mx-auto flex flex-col min-h-screen overflow-hidden bg-background-light">
                        {/* Header */}
                        <div className="bg-gradient-to-br from-primary to-primary-dark text-white px-6 pt-12 pb-8">
                            <div className="flex items-center justify-between mb-6">
                                <div>
                                    <h1 className="text-2xl font-bold mb-1">Hello, {driver.firstName || driver.name}!</h1>
                                    <p className="text-white/80 text-sm">{driver.isInternal ? 'Internal Fleet' : 'External Partner'} • {driver.vehicleId}</p>
                                </div>
                                <div className="flex items-center gap-3">
                                    <button 
                                        className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center hover:bg-white/30 transition-colors"
                                        onClick={() => setCurrentView('ai-support')}
                                    >
                                        <span className="material-symbols-outlined text-[20px]">smart_toy</span>
                                    </button>
                                    <button 
                                        className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center hover:bg-white/30 transition-colors"
                                        onClick={() => setCurrentView('profile')}
                                    >
                                        <span className="material-symbols-outlined text-[20px]">person</span>
                                    </button>
                                </div>
                            </div>
                            
                            <button 
                                className={\`flex items-center gap-2 px-4 py-2 rounded-full border-2 transition-all \${driverStatus?.isOnDuty ? 'bg-emerald-500 border-emerald-500' : 'bg-red-500 border-red-500'}\`}
                                onClick={toggleStatus}
                            >
                                <span className="material-symbols-outlined text-[18px]">
                                    {driverStatus?.isOnDuty ? 'toggle_on' : 'toggle_off'}
                                </span>
                                <span className="font-semibold">
                                    {driverStatus?.isOnDuty ? 'On Duty' : 'Off Duty'}
                                </span>
                            </button>
                        </div>

                        {/* Content */}
                        <div className="flex-1 px-6 py-6 -mt-4 bg-background-light rounded-t-3xl relative z-10">
                            {error && (
                                <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm mb-4">
                                    {error}
                                </div>
                            )}
                            
                            {success && (
                                <div className="bg-green-50 border border-green-200 text-green-600 px-4 py-3 rounded-xl text-sm mb-4">
                                    {success}
                                </div>
                            )}

                            {/* Stats */}
                            <div className="grid grid-cols-2 gap-4 mb-6">
                                <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                                    <div className="flex items-center gap-2 text-emerald-600 mb-2">
                                        <span className="material-symbols-outlined text-[20px]">local_shipping</span>
                                        <span className="text-xs font-semibold uppercase tracking-wider">Active</span>
                                    </div>
                                    <p className="text-2xl font-bold text-gray-900">{notifications.length}</p>
                                    <p className="text-xs text-gray-500">Requests</p>
                                </div>
                                <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                                    <div className="flex items-center gap-2 text-purple-deep mb-2">
                                        <span className="material-symbols-outlined text-[20px]">star</span>
                                        <span className="text-xs font-semibold uppercase tracking-wider">Trust</span>
                                    </div>
                                    <p className="text-2xl font-bold text-gray-900">{Math.round((driver.trustScore || 0.92) * 100)}</p>
                                    <p className="text-xs text-gray-500">Score</p>
                                </div>
                            </div>

                            {/* Privacy Notice */}
                            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6">
                                <div className="flex items-center gap-2 text-yellow-800 mb-2">
                                    <span className="material-symbols-outlined text-[16px]">shield</span>
                                    <span className="text-xs font-bold uppercase tracking-wider">Privacy & Autonomy Notice</span>
                                </div>
                                <p className="text-yellow-800 text-xs leading-relaxed">
                                    Navigation assistance is provided for convenience only. Route choice remains entirely with the driver and is never evaluated. We collect only minimal location data required for delivery confirmation.
                                </p>
                            </div>

                            {/* Notifications */}
                            <div className="mb-6">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                        <span className="material-symbols-outlined text-[20px]">notifications</span>
                                        Delivery Requests
                                    </h3>
                                    <span className="text-xs text-gray-500">Auto-refresh: 15s</span>
                                </div>

                                {loading ? (
                                    <div className="text-center py-12">
                                        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                                        <p className="text-gray-500">Loading requests...</p>
                                    </div>
                                ) : notifications.filter(n => n.status === 'PENDING').length === 0 ? (
                                    <div className="text-center py-12">
                                        <span className="material-symbols-outlined text-6xl text-gray-300 mb-4 block">inbox</span>
                                        <h4 className="font-bold text-gray-900 mb-2">No New Requests</h4>
                                        <p className="text-sm text-gray-500">You'll be notified when new delivery assistance is needed</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {notifications
                                            .filter(notification => notification.status === 'PENDING')
                                            .map(notification => (
                                                <NotificationCard
                                                    key={notification.id}
                                                    notification={notification}
                                                    onAccept={(parcelId) => handleNotificationResponse(parcelId, 'ACCEPT')}
                                                    onEscalate={(parcelId) => handleNotificationResponse(parcelId, 'ESCALATE')}
                                                    processing={processingNotifications.has(notification.parcelId)}
                                                />
                                            ))
                                        }
                                    </div>
                                )}
                            </div>

                            {/* Quick Actions */}
                            <div className="grid grid-cols-3 gap-4">
                                <button className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center hover:shadow-md transition-shadow">
                                    <div className="w-10 h-10 bg-primary/10 text-primary rounded-lg flex items-center justify-center mx-auto mb-2">
                                        <span className="material-symbols-outlined text-[20px]">qr_code_scanner</span>
                                    </div>
                                    <span className="text-xs font-semibold text-gray-700">Scan Parcel</span>
                                </button>
                                <button className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center hover:shadow-md transition-shadow">
                                    <div className="w-10 h-10 bg-purple-deep/10 text-purple-deep rounded-lg flex items-center justify-center mx-auto mb-2">
                                        <span className="material-symbols-outlined text-[20px]">history</span>
                                    </div>
                                    <span className="text-xs font-semibold text-gray-700">History</span>
                                </button>
                                <button 
                                    className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center hover:shadow-md transition-shadow"
                                    onClick={() => setCurrentView('ai-support')}
                                >
                                    <div className="w-10 h-10 bg-blue-500/10 text-blue-600 rounded-lg flex items-center justify-center mx-auto mb-2">
                                        <span className="material-symbols-outlined text-[20px]">headset_mic</span>
                                    </div>
                                    <span className="text-xs font-semibold text-gray-700">Support</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

        // Main App Component
        function App() {
            const [driver, setDriver] = useState(null);
            const [loading, setLoading] = useState(true);

            useEffect(() => {
                // Check for existing login
                const token = localStorage.getItem('driver_token');
                const driverData = localStorage.getItem('driver_data');
                
                if (token && driverData) {
                    try {
                        setDriver(JSON.parse(driverData));
                    } catch (err) {
                        localStorage.removeItem('driver_token');
                        localStorage.removeItem('driver_data');
                    }
                }
                
                setLoading(false);
            }, []);

            const handleLogin = (driverData) => {
                setDriver(driverData);
            };

            const handleLogout = () => {
                localStorage.removeItem('driver_token');
                localStorage.removeItem('driver_data');
                setDriver(null);
            };

            if (loading) {
                return (
                    <div className="bg-background-light min-h-screen flex items-center justify-center">
                        <div className="text-center">
                            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                            <p className="text-gray-500">Loading...</p>
                        </div>
                    </div>
                );
            }

            return driver ? (
                <Dashboard driver={driver} onLogout={handleLogout} />
            ) : (
                <LoginScreen onLogin={handleLogin} />
            );
        }

        const root = ReactDOM.createRoot(document.getElementById('root'));
        root.render(<App />);
    </script>
</body>
</html>
  `);
});

app.listen(PORT, () => {
  console.log(`🚛 Thuranth Driver Mobile App (Enhanced) running on http://localhost:${PORT}`);
});