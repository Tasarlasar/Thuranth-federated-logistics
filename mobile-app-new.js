const express = require('express');
const path = require('path');

const app = express();
const PORT = 19007; // Different port to avoid caching

app.use(express.static('public'));
app.use(express.json());

// API proxy endpoints (keeping existing ones)
app.get('/api/v1/notifications', async (req, res) => {
  try {
    const { driverId, status } = req.query;
    const apiUrl = `http://localhost:3001/api/v1/notifications?driverId=${driverId}${status ? '&status=' + status : ''}`;
    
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

// Driver registration proxy endpoint
app.post('/api/driver/register', async (req, res) => {
  try {
    console.log('📝 Driver registration request received:', req.body);
    const apiUrl = 'http://localhost:3001/api/driver/register';
    
    const fetch = (await import('node-fetch')).default;
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body)
    });
    
    if (!response.ok) {
      console.error('❌ Backend registration failed:', response.status, response.statusText);
      const errorText = await response.text();
      console.error('Error response:', errorText);
      return res.status(response.status).json({ 
        success: false, 
        error: `Backend registration failed: ${response.statusText}` 
      });
    }
    
    const data = await response.json();
    console.log('✅ Backend registration successful:', data);
    
    res.json(data);
  } catch (error) {
    console.error('❌ Proxy registration error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to register driver: ' + error.message 
    });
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

// Blockchain tracking endpoint
app.post('/api/blockchain/track-parcel', async (req, res) => {
  try {
    const { trackingId, action, driverId, driverName, timestamp, location, parcelDetails } = req.body;
    
    console.log(`🔗 Blockchain tracking: ${trackingId} - ${action}`);
    
    // Simulate blockchain tracking (in production, this would call the actual blockchain service)
    const blockchainRecord = {
      trackingId,
      action,
      driverId,
      driverName,
      timestamp,
      location,
      parcelDetails,
      blockHash: `0x${Math.random().toString(16).substr(2, 64)}`,
      transactionId: `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      blockNumber: Math.floor(Math.random() * 1000000) + 500000,
      gasUsed: Math.floor(Math.random() * 50000) + 21000,
      status: 'confirmed'
    };
    
    // Store in blockchain records (in-memory for demo)
    if (!global.blockchainRecords) {
      global.blockchainRecords = [];
    }
    global.blockchainRecords.push(blockchainRecord);
    
    // Update parcel with blockchain info
    const parcel = parcels.find(p => p.trackingNumber === trackingId);
    if (parcel) {
      if (!parcel.custodyChain) {
        parcel.custodyChain = [];
      }
      parcel.custodyChain.push(blockchainRecord);
      parcel.blockchainHash = blockchainRecord.blockHash;
      parcel.lastBlockchainUpdate = timestamp;
    }
    
    res.json({
      success: true,
      blockchainRecord,
      message: `Parcel ${trackingId} tracked on blockchain`
    });
    
  } catch (error) {
    console.error('❌ Blockchain tracking error:', error);
    res.status(500).json({
      success: false,
      error: 'Blockchain tracking failed'
    });
  }
});

// Get blockchain history for a parcel
app.get('/api/blockchain/parcel/:trackingId/history', (req, res) => {
  try {
    const { trackingId } = req.params;
    
    if (!global.blockchainRecords) {
      global.blockchainRecords = [];
    }
    
    const parcelHistory = global.blockchainRecords.filter(record => record.trackingId === trackingId);
    
    res.json({
      success: true,
      trackingId,
      history: parcelHistory,
      totalRecords: parcelHistory.length
    });
    
  } catch (error) {
    console.error('❌ Blockchain history error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch blockchain history'
    });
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
  const timestamp = Date.now();
  const html = `
<!DOCTYPE html>
<html class="light" lang="en">
<head>
    <meta charset="utf-8"/>
    <meta content="width=device-width, initial-scale=1.0" name="viewport"/>
    <title>Thuranth Driver - Mobile Dashboard</title>
    <link href="https://fonts.googleapis.com" rel="preconnect"/>
    <link crossorigin="" href="https://fonts.gstatic.com" rel="preconnect"/>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700;800&display=swap" rel="stylesheet"/>
    <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet"/>
    <script src="https://cdn.tailwindcss.com?plugins=forms,container-queries&v=${timestamp}"></script>
    <script src="https://unpkg.com/react@18/umd/react.development.js"></script>
    <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
    <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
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
        body {
            min-height: max(884px, 100dvh);
            font-family: 'Inter', sans-serif;
        }
    </style>
</head>
<body class="bg-background-light min-h-screen font-display flex flex-col items-center justify-center p-4">
    <div id="root"></div>

    <script type="text/babel">
        const { useState, useEffect } = React;

// Firebase configuration and authentication for drivers
const firebaseConfig = {
  apiKey: "AIzaSyCsOooGYpZ4phLWrkKJb5k86A5cl1j_DHs",
  authDomain: "thuranth-7fd40.firebaseapp.com",
  projectId: "thuranth-7fd40",
  storageBucket: "thuranth-7fd40.firebasestorage.app",
  messagingSenderId: "826227470246",
  appId: "1:826227470246:web:c28496dea91176e03d2967"
};

// Firebase Auth Service for Drivers - Simplified Browser-Compatible Version
class DriverFirebaseAuth {
  constructor() {
    this.auth = null;
    this.db = null;
    this.initialized = false;
    this.firebase = null;
  }

  async initialize() {
    if (this.initialized) return;
    
    try {
      // Load Firebase SDK scripts dynamically - using v8 for better compatibility
      if (!window.firebase) {
        await this.loadFirebaseScripts();
      }
      
      // Initialize Firebase
      if (!window.firebase.apps.length) {
        this.firebase = window.firebase.initializeApp(firebaseConfig);
      } else {
        this.firebase = window.firebase.app();
      }
      
      this.auth = window.firebase.auth();
      this.db = window.firebase.firestore();
      this.initialized = true;
      
      console.log('🔥 Firebase initialized for Driver Authentication');
    } catch (error) {
      console.error('❌ Firebase initialization failed:', error);
      // Fallback to mock implementation for demo
      this.initializeMockFirebase();
    }
  }

  async loadFirebaseScripts() {
    return new Promise((resolve, reject) => {
      // Load Firebase v8 SDK for better browser compatibility
      const coreScript = document.createElement('script');
      coreScript.src = 'https://www.gstatic.com/firebasejs/8.10.1/firebase-app.js';
      coreScript.onload = () => {
        // Load Firebase auth
        const authScript = document.createElement('script');
        authScript.src = 'https://www.gstatic.com/firebasejs/8.10.1/firebase-auth.js';
        authScript.onload = () => {
          // Load Firebase firestore
          const firestoreScript = document.createElement('script');
          firestoreScript.src = 'https://www.gstatic.com/firebasejs/8.10.1/firebase-firestore.js';
          firestoreScript.onload = resolve;
          firestoreScript.onerror = reject;
          document.head.appendChild(firestoreScript);
        };
        authScript.onerror = reject;
        document.head.appendChild(authScript);
      };
      coreScript.onerror = reject;
      document.head.appendChild(coreScript);
    });
  }

  initializeMockFirebase() {
    // Mock Firebase for demo purposes if real Firebase fails
    console.log('🔧 Using mock Firebase for demo');
    this.initialized = true;
    this.auth = {
      signInWithEmailAndPassword: async (email, password) => {
        return {
          user: {
            uid: 'mock-uid-' + Date.now(),
            email: email,
            getIdToken: async () => 'mock-token-' + Date.now(),
            updateProfile: async () => {}
          }
        };
      },
      createUserWithEmailAndPassword: async (email, password) => {
        return {
          user: {
            uid: 'mock-uid-' + Date.now(),
            email: email,
            getIdToken: async () => 'mock-token-' + Date.now(),
            updateProfile: async () => {}
          }
        };
      },
      signOut: async () => {},
      onAuthStateChanged: (callback) => callback(null)
    };
    this.db = {
      collection: () => ({
        doc: () => ({
          set: async () => {},
          get: async () => ({ exists: false }),
          update: async () => {}
        })
      })
    };
  }

  async signInWithEmail(email, password) {
    await this.initialize();
    
    try {
      const userCredential = await this.auth.signInWithEmailAndPassword(email, password);
      const user = userCredential.user;
      
      // Get driver profile from Firestore
      const driverProfile = await this.getDriverProfile(user.uid);
      
      // Update last login
      await this.updateLastLogin(user.uid);
      
      console.log('✅ Driver Firebase Auth: Sign in successful');
      return {
        success: true,
        driver: driverProfile,
        token: await user.getIdToken()
      };
    } catch (error) {
      console.error('❌ Driver Firebase Auth: Sign in failed', error);
      return {
        success: false,
        error: this.getAuthErrorMessage(error.code)
      };
    }
  }

  async createDriverAccount(email, password, driverData) {
    await this.initialize();
    
    try {
      const userCredential = await this.auth.createUserWithEmailAndPassword(email, password);
      const user = userCredential.user;
      
      // Update display name
      await user.updateProfile({ displayName: driverData.fullName });
      
      // Create driver profile in Firestore
      const driverProfile = await this.createDriverProfile(user, driverData);
      
      console.log('✅ Driver Firebase Auth: Account created successfully');
      return {
        success: true,
        driver: driverProfile,
        token: await user.getIdToken()
      };
    } catch (error) {
      console.error('❌ Driver Firebase Auth: Account creation failed', error);
      return {
        success: false,
        error: this.getAuthErrorMessage(error.code)
      };
    }
  }

  async signOut() {
    if (!this.auth) return;
    
    try {
      await this.auth.signOut();
      console.log('✅ Driver Firebase Auth: Sign out successful');
    } catch (error) {
      console.error('❌ Driver Firebase Auth: Sign out failed', error);
    }
  }

  async createDriverProfile(user, driverData) {
    const driverProfile = {
      uid: user.uid,
      email: user.email,
      fullName: driverData.fullName,
      name: driverData.fullName, // Add name field for compatibility
      phoneNumber: driverData.phoneNumber,
      vehicleNumber: driverData.vehicleNumber,
      vehicleType: driverData.vehicleType,
      role: 'driver',
      status: 'AVAILABLE',
      verified: false,
      createdAt: new Date(),
      lastLogin: new Date(),
      stats: {
        totalDeliveries: 0,
        completedDeliveries: 0,
        rating: 5.0,
        efficiency: 0
      }
    };

    try {
      if (this.db && this.db.collection) {
        await this.db.collection('drivers').doc(user.uid).set(driverProfile);
        console.log('✅ Driver profile created in Firestore');
      } else {
        console.log('🔧 Mock Firestore - driver profile created locally');
      }
    } catch (error) {
      console.error('❌ Failed to create driver profile in Firestore:', error);
    }
    
    return driverProfile;
  }

  async getDriverProfile(uid) {
    try {
      if (this.db && this.db.collection) {
        const driverDoc = await this.db.collection('drivers').doc(uid).get();
        if (driverDoc.exists) {
          const data = driverDoc.data();
          return {
            ...data,
            id: uid,
            createdAt: data.createdAt instanceof Date ? data.createdAt : new Date(),
            lastLogin: data.lastLogin instanceof Date ? data.lastLogin : new Date()
          };
        }
      }
      
      // Return mock profile if Firestore is not available
      return {
        uid: uid,
        id: uid,
        email: 'mock@driver.com',
        fullName: 'Mock Driver',
        phoneNumber: '+1234567890',
        vehicleNumber: 'MOCK-123',
        vehicleType: 'motorcycle',
        role: 'driver',
        status: 'AVAILABLE',
        verified: true,
        createdAt: new Date(),
        lastLogin: new Date(),
        stats: {
          totalDeliveries: 0,
          completedDeliveries: 0,
          rating: 5.0,
          efficiency: 0
        }
      };
    } catch (error) {
      console.error('❌ Failed to get driver profile:', error);
      return null;
    }
  }

  async updateLastLogin(uid) {
    try {
      if (this.db && this.db.collection) {
        await this.db.collection('drivers').doc(uid).update({ 
          lastLogin: new Date()
        });
      }
    } catch (error) {
      console.error('❌ Failed to update last login:', error);
    }
  }

  onAuthStateChange(callback) {
    if (!this.auth) return () => {};
    
    return this.auth.onAuthStateChanged(async (firebaseUser) => {
      if (firebaseUser) {
        const driverProfile = await this.getDriverProfile(firebaseUser.uid);
        callback(driverProfile);
      } else {
        callback(null);
      }
    });
  }

  getAuthErrorMessage(errorCode) {
    const errorMessages = {
      'auth/user-not-found': 'No driver account found with this email address.',
      'auth/wrong-password': 'Incorrect password. Please try again.',
      'auth/email-already-in-use': 'A driver account with this email already exists.',
      'auth/weak-password': 'Password should be at least 6 characters long.',
      'auth/invalid-email': 'Please enter a valid email address.',
      'auth/too-many-requests': 'Too many failed attempts. Please try again later.',
      'auth/network-request-failed': 'Network error. Please check your connection.'
    };

    return errorMessages[errorCode] || 'An unexpected error occurred. Please try again.';
  }
}

// Initialize Firebase Auth Service
const driverFirebaseAuth = new DriverFirebaseAuth();

        // Firebase Authentication Step - First step in registration
        function FirebaseAuthStep({ onNext, onBack, error }) {
            const [email, setEmail] = useState('');
            const [password, setPassword] = useState('');
            const [confirmPassword, setConfirmPassword] = useState('');
            const [showPassword, setShowPassword] = useState(false);
            const [showConfirmPassword, setShowConfirmPassword] = useState(false);
            const [loading, setLoading] = useState(false);
            const [localError, setLocalError] = useState('');

            const handleSubmit = async (e) => {
                e.preventDefault();
                setLocalError('');

                // Validation
                if (password !== confirmPassword) {
                    setLocalError('Passwords do not match');
                    return;
                }

                if (password.length < 6) {
                    setLocalError('Password must be at least 6 characters long');
                    return;
                }

                setLoading(true);

                try {
                    // Validate email format
                    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                    if (!emailRegex.test(email)) {
                        setLocalError('Please enter a valid email address');
                        setLoading(false);
                        return;
                    }

                    // Pass credentials to next step
                    onNext({ email, password });
                } catch (err) {
                    console.error('Firebase auth step error:', err);
                    setLocalError('An error occurred. Please try again.');
                }

                setLoading(false);
            };

            return (
                <div className="bg-background-light min-h-screen flex flex-col font-display text-text-main antialiased">
                    <header className="flex items-center justify-between p-4 pb-2 sticky top-0 z-10 bg-background-light/95 backdrop-blur-sm">
                        <button 
                            className="flex size-12 shrink-0 items-center justify-center rounded-full active:bg-black/5 transition-colors"
                            onClick={onBack}
                        >
                            <span className="material-symbols-outlined text-text-main" style={{fontSize: '24px'}}>arrow_back</span>
                        </button>
                        <h2 className="text-text-main text-lg font-bold leading-tight tracking-[-0.015em] flex-1 text-center pr-12">Create Account</h2>
                    </header>

                    {/* Progress Indicators */}
                    <div className="flex w-full flex-row items-center justify-center gap-3 py-6 px-4">
                        <div className="h-2.5 w-8 rounded-full bg-primary shadow-sm shadow-primary/50 transition-all duration-300"></div>
                        <div className="h-2.5 w-2.5 rounded-full bg-primary/20"></div>
                        <div className="h-2.5 w-2.5 rounded-full bg-primary/20"></div>
                        <div className="h-2.5 w-2.5 rounded-full bg-primary/20"></div>
                    </div>

                    <main className="flex-1 flex flex-col px-4 w-full max-w-md mx-auto">
                        <div className="pb-6 pt-2">
                            <h1 className="text-text-main tracking-tight text-[32px] font-bold leading-tight">Firebase Authentication</h1>
                            <p className="text-neutral-500 mt-2 text-base">Create your secure driver account with Firebase.</p>
                        </div>

                        {(error || localError) && (
                            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm mb-4">
                                {error || localError}
                            </div>
                        )}

                        <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
                            {/* Email Input */}
                            <label className="flex flex-col w-full group">
                                <span className="text-text-main text-base font-medium leading-normal pb-2 group-focus-within:text-primary transition-colors">Email Address</span>
                                <div className="relative">
                                    <input 
                                        className="form-input flex w-full min-w-0 resize-none overflow-hidden rounded-xl text-text-main bg-white border border-neutral-200 h-14 p-[15px] text-base font-normal leading-normal placeholder:text-neutral-400 focus:outline-0 focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all shadow-sm" 
                                        placeholder="driver@example.com" 
                                        type="email" 
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                    />
                                    <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none">email</span>
                                </div>
                            </label>

                            {/* Password Input */}
                            <label className="flex flex-col w-full group">
                                <span className="text-text-main text-base font-medium leading-normal pb-2 group-focus-within:text-primary transition-colors">Password</span>
                                <div className="relative">
                                    <input 
                                        className="form-input flex w-full min-w-0 resize-none overflow-hidden rounded-xl text-text-main bg-white border border-neutral-200 h-14 p-[15px] pr-12 text-base font-normal leading-normal placeholder:text-neutral-400 focus:outline-0 focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all shadow-sm" 
                                        placeholder="Minimum 6 characters" 
                                        type={showPassword ? "text" : "password"}
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                        minLength={6}
                                    />
                                    <button 
                                        type="button"
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-primary transition-colors"
                                        onClick={() => setShowPassword(!showPassword)}
                                    >
                                        <span className="material-symbols-outlined text-[20px]">
                                            {showPassword ? 'visibility_off' : 'visibility'}
                                        </span>
                                    </button>
                                </div>
                            </label>

                            {/* Confirm Password Input */}
                            <label className="flex flex-col w-full group">
                                <span className="text-text-main text-base font-medium leading-normal pb-2 group-focus-within:text-primary transition-colors">Confirm Password</span>
                                <div className="relative">
                                    <input 
                                        className="form-input flex w-full min-w-0 resize-none overflow-hidden rounded-xl text-text-main bg-white border border-neutral-200 h-14 p-[15px] pr-12 text-base font-normal leading-normal placeholder:text-neutral-400 focus:outline-0 focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all shadow-sm" 
                                        placeholder="Re-enter your password" 
                                        type={showConfirmPassword ? "text" : "password"}
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        required
                                    />
                                    <button 
                                        type="button"
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-primary transition-colors"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    >
                                        <span className="material-symbols-outlined text-[20px]">
                                            {showConfirmPassword ? 'visibility_off' : 'visibility'}
                                        </span>
                                    </button>
                                </div>
                            </label>

                            {/* Firebase Info */}
                            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                                <div className="flex items-center gap-2 mb-2">
                                    <span className="material-symbols-outlined text-blue-600 text-[20px]">security</span>
                                    <span className="text-blue-800 font-semibold text-sm">Secure Firebase Authentication</span>
                                </div>
                                <p className="text-blue-700 text-xs leading-relaxed">
                                    Your account will be secured with Google Firebase authentication. This ensures your data is protected with enterprise-grade security.
                                </p>
                            </div>

                            <div className="flex-1 min-h-[40px]"></div>

                            <div className="pb-8 pt-4 sticky bottom-0 bg-background-light">
                                <button 
                                    type="submit"
                                    disabled={loading}
                                    className="w-full h-14 rounded-xl bg-primary hover:bg-primary-dark active:scale-[0.98] transition-all flex items-center justify-center gap-2 group shadow-lg shadow-primary/25 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {loading ? (
                                        <>
                                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                            <span className="text-white font-bold text-lg tracking-wide">Creating Account...</span>
                                        </>
                                    ) : (
                                        <>
                                            <span className="text-white font-bold text-lg tracking-wide">Continue</span>
                                            <span className="material-symbols-outlined text-white group-hover:translate-x-1 transition-transform">arrow_forward</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </main>
                </div>
            );
        }

        // Registration Step 2 - Personal Details (driver_registration_2)
        function RegistrationStep2({ onNext, onBack }) {
            const [formData, setFormData] = useState({
                fullName: '',
                phoneNumber: '',
                vehicleNumber: ''
            });

            const handleSubmit = (e) => {
                e.preventDefault();
                onNext(formData);
            };

            return (
                <div className="bg-background-light min-h-screen flex flex-col font-display text-text-main antialiased">
                    <header className="flex items-center justify-between p-4 pb-2 sticky top-0 z-10 bg-background-light/95 backdrop-blur-sm">
                        <button 
                            className="flex size-12 shrink-0 items-center justify-center rounded-full active:bg-black/5 transition-colors"
                            onClick={onBack}
                        >
                            <span className="material-symbols-outlined text-text-main" style={{fontSize: '24px'}}>arrow_back</span>
                        </button>
                        <h2 className="text-text-main text-lg font-bold leading-tight tracking-[-0.015em] flex-1 text-center pr-12">Register</h2>
                    </header>

                    {/* Progress Indicators */}
                    <div className="flex w-full flex-row items-center justify-center gap-3 py-6 px-4">
                        <div className="h-2.5 w-2.5 rounded-full bg-primary/40"></div>
                        <div className="h-2.5 w-8 rounded-full bg-primary shadow-sm shadow-primary/50 transition-all duration-300"></div>
                        <div className="h-2.5 w-2.5 rounded-full bg-primary/20"></div>
                        <div className="h-2.5 w-2.5 rounded-full bg-primary/20"></div>
                    </div>

                    <main className="flex-1 flex flex-col px-4 w-full max-w-md mx-auto">
                        <div className="pb-6 pt-2">
                            <h1 className="text-text-main tracking-tight text-[32px] font-bold leading-tight">Personal Details</h1>
                            <p className="text-neutral-500 mt-2 text-base">Please fill in your information to start driving.</p>
                        </div>

                        <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
                            {/* Full Name Input */}
                            <label className="flex flex-col w-full group">
                                <span className="text-text-main text-base font-medium leading-normal pb-2 group-focus-within:text-primary transition-colors">Full Name</span>
                                <div className="relative">
                                    <input 
                                        className="form-input flex w-full min-w-0 resize-none overflow-hidden rounded-xl text-text-main bg-white border border-neutral-200 h-14 p-[15px] text-base font-normal leading-normal placeholder:text-neutral-400 focus:outline-0 focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all shadow-sm" 
                                        placeholder="Ex. John Doe" 
                                        type="text" 
                                        value={formData.fullName}
                                        onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                                        required
                                    />
                                    <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none">person</span>
                                </div>
                            </label>

                            {/* Phone Number Input */}
                            <label className="flex flex-col w-full group">
                                <span className="text-text-main text-base font-medium leading-normal pb-2 group-focus-within:text-primary transition-colors">Phone Number</span>
                                <div className="relative">
                                    <input 
                                        className="form-input flex w-full min-w-0 resize-none overflow-hidden rounded-xl text-text-main bg-white border border-neutral-200 h-14 p-[15px] text-base font-normal leading-normal placeholder:text-neutral-400 focus:outline-0 focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all shadow-sm" 
                                        placeholder="(555) 000-0000" 
                                        type="tel" 
                                        value={formData.phoneNumber}
                                        onChange={(e) => setFormData({...formData, phoneNumber: e.target.value})}
                                        required
                                    />
                                    <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none">phone</span>
                                </div>
                            </label>

                            {/* Vehicle Number Input */}
                            <label className="flex flex-col w-full group">
                                <span className="text-text-main text-base font-medium leading-normal pb-2 group-focus-within:text-primary transition-colors">Vehicle Number</span>
                                <div className="relative">
                                    <input 
                                        className="form-input flex w-full min-w-0 resize-none overflow-hidden rounded-xl text-text-main bg-white border border-neutral-200 h-14 p-[15px] text-base font-normal leading-normal placeholder:text-neutral-400 focus:outline-0 focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all shadow-sm uppercase placeholder:normal-case" 
                                        placeholder="Ex. ABC-1234" 
                                        type="text" 
                                        value={formData.vehicleNumber}
                                        onChange={(e) => setFormData({...formData, vehicleNumber: e.target.value})}
                                        required
                                    />
                                    <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none">directions_car</span>
                                </div>
                            </label>

                            <div className="flex-1 min-h-[40px]"></div>

                            <div className="pb-8 pt-4 sticky bottom-0 bg-background-light">
                                <button 
                                    type="submit"
                                    className="w-full h-14 rounded-xl bg-primary hover:bg-primary-dark active:scale-[0.98] transition-all flex items-center justify-center gap-2 group shadow-lg shadow-primary/25"
                                >
                                    <span className="text-white font-bold text-lg tracking-wide">Next Step</span>
                                    <span className="material-symbols-outlined text-white group-hover:translate-x-1 transition-transform">arrow_forward</span>
                                </button>
                            </div>
                        </form>
                    </main>
                </div>
            );
        }

        // Registration Step 1 - Vehicle Details (driver_registration_1)
        function RegistrationStep1({ onNext, onBack, formData }) {
            const [vehicleType, setVehicleType] = useState('motorcycle');
            const [registrationDoc, setRegistrationDoc] = useState('');
            const [licensePlatePhoto, setLicensePlatePhoto] = useState(null);
            const [licensePlatePreview, setLicensePlatePreview] = useState('');

            const handleLicensePlateUpload = (e) => {
                const file = e.target.files[0];
                if (file) {
                    setLicensePlatePhoto(file);
                    const reader = new FileReader();
                    reader.onload = (e) => {
                        setLicensePlatePreview(e.target.result);
                    };
                    reader.readAsDataURL(file);
                }
            };

            const handleSubmit = (e) => {
                e.preventDefault();
                onNext({ 
                    ...formData, 
                    vehicleType, 
                    registrationDoc, 
                    licensePlatePhoto,
                    licensePlatePreview 
                });
            };

            return (
                <div className="bg-background-light min-h-screen flex flex-col font-display text-text-main antialiased">
                    <header className="flex items-center justify-between p-4 pb-2 sticky top-0 z-10 bg-background-light/95 backdrop-blur-sm">
                        <button 
                            className="flex size-12 shrink-0 items-center justify-center rounded-full active:bg-black/5 transition-colors"
                            onClick={onBack}
                        >
                            <span className="material-symbols-outlined text-text-main" style={{fontSize: '24px'}}>arrow_back</span>
                        </button>
                        <h2 className="text-text-main text-lg font-bold leading-tight tracking-[-0.015em] flex-1 text-center pr-12">Register</h2>
                    </header>

                    {/* Progress Indicators */}
                    <div className="flex w-full flex-row items-center justify-center gap-3 py-6 px-4">
                        <div className="h-2.5 w-2.5 rounded-full bg-primary/40"></div>
                        <div className="h-2.5 w-2.5 rounded-full bg-primary/40"></div>
                        <div className="h-2.5 w-8 rounded-full bg-primary shadow-sm shadow-primary/50 transition-all duration-300"></div>
                        <div className="h-2.5 w-2.5 rounded-full bg-primary/20"></div>
                    </div>

                    <main className="flex-1 flex flex-col px-4 w-full max-w-md mx-auto">
                        <div className="pb-6 pt-2">
                            <h1 className="text-text-main tracking-tight text-[32px] font-bold leading-tight">Vehicle Details</h1>
                            <p className="text-neutral-500 mt-2 text-base">Provide information about your delivery vehicle.</p>
                        </div>

                        <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
                            {/* Vehicle Type Selection */}
                            <div className="flex flex-col w-full gap-2">
                                <span className="text-text-main text-base font-medium leading-normal">Vehicle Type</span>
                                <div className="grid grid-cols-3 gap-3">
                                    {[
                                        { value: 'motorcycle', icon: 'motorcycle', label: 'Bike' },
                                        { value: 'car', icon: 'directions_car', label: 'Car' },
                                        { value: 'van', icon: 'local_shipping', label: 'Van' }
                                    ].map((vehicle) => (
                                        <label key={vehicle.value} className="cursor-pointer group">
                                            <input 
                                                className="peer sr-only" 
                                                name="vehicle_type" 
                                                type="radio"
                                                value={vehicle.value}
                                                checked={vehicleType === vehicle.value}
                                                onChange={(e) => setVehicleType(e.target.value)}
                                            />
                                            <div className="flex flex-col items-center justify-center rounded-xl bg-white border border-neutral-200 p-3 h-24 transition-all peer-checked:border-primary peer-checked:ring-1 peer-checked:ring-primary peer-checked:bg-primary/5 hover:border-primary/50">
                                                <span className="material-symbols-outlined text-3xl mb-1 text-neutral-500 peer-checked:text-primary">{vehicle.icon}</span>
                                                <span className="text-xs font-medium text-neutral-600 peer-checked:text-primary">{vehicle.label}</span>
                                            </div>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            {/* License Plate Photo */}
                            <div className="flex flex-col w-full gap-2">
                                <span className="text-text-main text-base font-medium leading-normal">License Plate Photo</span>
                                {licensePlatePreview ? (
                                    <div className="relative">
                                        <img 
                                            src={licensePlatePreview} 
                                            alt="License Plate" 
                                            className="w-full h-40 object-cover rounded-xl border border-neutral-200"
                                        />
                                        <button 
                                            type="button"
                                            onClick={() => {
                                                setLicensePlatePhoto(null);
                                                setLicensePlatePreview('');
                                            }}
                                            className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                                        >
                                            <span className="material-symbols-outlined text-[16px]">close</span>
                                        </button>
                                        <div className="absolute bottom-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-xs">
                                            {licensePlatePhoto?.name}
                                        </div>
                                    </div>
                                ) : (
                                    <label className="relative flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-neutral-300 bg-white/50 p-8 transition-all hover:border-primary hover:bg-primary/5 active:scale-[0.99] group cursor-pointer">
                                        <div className="flex size-14 items-center justify-center rounded-full bg-primary/10 mb-3 group-hover:bg-primary/20 transition-colors">
                                            <span className="material-symbols-outlined text-3xl text-primary">add_a_photo</span>
                                        </div>
                                        <p className="text-sm font-medium text-text-main">Tap to upload photo</p>
                                        <p className="text-xs text-neutral-500 mt-1">Make sure plate is clearly visible</p>
                                        <input 
                                            type="file" 
                                            accept="image/*" 
                                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                            onChange={handleLicensePlateUpload}
                                        />
                                    </label>
                                )}
                            </div>

                            {/* Registration Document Number */}
                            <label className="flex flex-col w-full group">
                                <span className="text-text-main text-base font-medium leading-normal pb-2 group-focus-within:text-primary transition-colors">Registration Document Number</span>
                                <div className="relative">
                                    <input 
                                        className="form-input flex w-full min-w-0 resize-none overflow-hidden rounded-xl text-text-main bg-white border border-neutral-200 h-14 p-[15px] text-base font-normal leading-normal placeholder:text-neutral-400 focus:outline-0 focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all shadow-sm uppercase placeholder:normal-case" 
                                        placeholder="Ex. RG-987654321" 
                                        type="text" 
                                        value={registrationDoc}
                                        onChange={(e) => setRegistrationDoc(e.target.value)}
                                        required
                                    />
                                    <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none">article</span>
                                </div>
                            </label>

                            <div className="flex-1 min-h-[40px]"></div>

                            <div className="pb-8 pt-4 sticky bottom-0 bg-background-light">
                                <button 
                                    type="submit"
                                    className="w-full h-14 rounded-xl bg-gradient-to-r from-primary to-primary-dark hover:brightness-105 active:scale-[0.98] transition-all flex items-center justify-center gap-2 group shadow-lg shadow-primary/25"
                                >
                                    <span className="text-white font-bold text-lg tracking-wide">Next Step</span>
                                    <span className="material-symbols-outlined text-white group-hover:translate-x-1 transition-transform">arrow_forward</span>
                                </button>
                            </div>
                        </form>
                    </main>
                </div>
            );
        }

        // Registration Step 3 - Verification (driver_registration_3)
        function RegistrationStep3({ onComplete, onBack, formData }) {
            const [agreed, setAgreed] = useState(false);
            const [licenseFront, setLicenseFront] = useState(null);
            const [licenseFrontPreview, setLicenseFrontPreview] = useState('');
            const [licenseBack, setLicenseBack] = useState(null);
            const [licenseBackPreview, setLicenseBackPreview] = useState('');

            const handleLicenseFrontUpload = (e) => {
                const file = e.target.files[0];
                if (file) {
                    setLicenseFront(file);
                    const reader = new FileReader();
                    reader.onload = (e) => {
                        setLicenseFrontPreview(e.target.result);
                    };
                    reader.readAsDataURL(file);
                }
            };

            const handleLicenseBackUpload = (e) => {
                const file = e.target.files[0];
                if (file) {
                    setLicenseBack(file);
                    const reader = new FileReader();
                    reader.onload = (e) => {
                        setLicenseBackPreview(e.target.result);
                    };
                    reader.readAsDataURL(file);
                }
            };

            const handleSubmit = (e) => {
                e.preventDefault();
                if (agreed) {
                    onComplete({ 
                        ...formData, 
                        verified: true,
                        licenseFront,
                        licenseFrontPreview,
                        licenseBack,
                        licenseBackPreview
                    });
                }
            };

            return (
                <div className="bg-background-light min-h-screen flex flex-col font-display text-text-main antialiased">
                    <header className="flex items-center justify-between p-4 pb-2 sticky top-0 z-10 bg-background-light/95 backdrop-blur-sm">
                        <button 
                            className="flex size-12 shrink-0 items-center justify-center rounded-full active:bg-black/5 transition-colors"
                            onClick={onBack}
                        >
                            <span className="material-symbols-outlined text-text-main" style={{fontSize: '24px'}}>arrow_back</span>
                        </button>
                        <h2 className="text-text-main text-lg font-bold leading-tight tracking-[-0.015em] flex-1 text-center pr-12">Verification</h2>
                    </header>

                    {/* Progress Indicators */}
                    <div className="flex w-full flex-row items-center justify-center gap-3 py-6 px-4">
                        <div className="h-2.5 w-2.5 rounded-full bg-primary/30"></div>
                        <div className="h-2.5 w-2.5 rounded-full bg-primary/30"></div>
                        <div className="h-2.5 w-2.5 rounded-full bg-primary/30"></div>
                        <div className="h-2.5 w-8 rounded-full bg-primary shadow-sm shadow-primary/50 transition-all duration-300"></div>
                    </div>

                    <main className="flex-1 flex flex-col px-4 w-full max-w-md mx-auto">
                        <div className="pb-6 pt-2">
                            <h1 className="text-text-main tracking-tight text-[32px] font-bold leading-tight">Verification & Finish</h1>
                            <p className="text-neutral-500 mt-2 text-base">Upload your documents to complete registration.</p>
                        </div>

                        <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
                            {/* Driver's License Front */}
                            <div className="flex flex-col gap-2">
                                <span className="text-text-main text-base font-medium leading-normal">Driver's License Front</span>
                                {licenseFrontPreview ? (
                                    <div className="relative">
                                        <img 
                                            src={licenseFrontPreview} 
                                            alt="License Front" 
                                            className="w-full h-40 object-cover rounded-xl border border-neutral-200"
                                        />
                                        <button 
                                            type="button"
                                            onClick={() => {
                                                setLicenseFront(null);
                                                setLicenseFrontPreview('');
                                            }}
                                            className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                                        >
                                            <span className="material-symbols-outlined text-[16px]">close</span>
                                        </button>
                                        <div className="absolute bottom-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-xs">
                                            {licenseFront?.name}
                                        </div>
                                    </div>
                                ) : (
                                    <label className="group relative flex h-40 w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-neutral-300 bg-white transition-all hover:border-primary hover:bg-neutral-50">
                                        <div className="flex flex-col items-center gap-3 transition-transform duration-300 group-hover:scale-105">
                                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary shadow-sm">
                                                <span className="material-symbols-outlined" style={{fontSize: '28px'}}>id_card</span>
                                            </div>
                                            <div className="text-center">
                                                <p className="text-sm font-semibold text-text-main">Upload Front</p>
                                                <p className="text-xs text-neutral-400">JPG or PNG</p>
                                            </div>
                                        </div>
                                        <input 
                                            accept="image/*" 
                                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                                            type="file"
                                            onChange={handleLicenseFrontUpload}
                                        />
                                    </label>
                                )}
                            </div>

                            {/* Driver's License Back */}
                            <div className="flex flex-col gap-2">
                                <span className="text-text-main text-base font-medium leading-normal">Driver's License Back</span>
                                {licenseBackPreview ? (
                                    <div className="relative">
                                        <img 
                                            src={licenseBackPreview} 
                                            alt="License Back" 
                                            className="w-full h-40 object-cover rounded-xl border border-neutral-200"
                                        />
                                        <button 
                                            type="button"
                                            onClick={() => {
                                                setLicenseBack(null);
                                                setLicenseBackPreview('');
                                            }}
                                            className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                                        >
                                            <span className="material-symbols-outlined text-[16px]">close</span>
                                        </button>
                                        <div className="absolute bottom-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-xs">
                                            {licenseBack?.name}
                                        </div>
                                    </div>
                                ) : (
                                    <label className="group relative flex h-40 w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-neutral-300 bg-white transition-all hover:border-primary hover:bg-neutral-50">
                                        <div className="flex flex-col items-center gap-3 transition-transform duration-300 group-hover:scale-105">
                                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary shadow-sm">
                                                <span className="material-symbols-outlined" style={{fontSize: '28px'}}>badge</span>
                                            </div>
                                            <div className="text-center">
                                                <p className="text-sm font-semibold text-text-main">Upload Back</p>
                                                <p className="text-xs text-neutral-400">JPG or PNG</p>
                                            </div>
                                        </div>
                                        <input 
                                            accept="image/*" 
                                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                                            type="file"
                                            onChange={handleLicenseBackUpload}
                                        />
                                    </label>
                                )}
                            </div>

                            {/* Terms and Conditions */}
                            <div className="pt-2">
                                <label className="flex items-start gap-3 cursor-pointer group">
                                    <div className="relative flex items-center pt-0.5">
                                        <input 
                                            className="h-5 w-5 rounded border-neutral-300 bg-white text-primary focus:ring-primary/50 transition-colors" 
                                            type="checkbox"
                                            checked={agreed}
                                            onChange={(e) => setAgreed(e.target.checked)}
                                        />
                                    </div>
                                    <span className="text-sm leading-snug text-neutral-600 select-none">
                                        I agree to the <a className="font-medium text-primary underline underline-offset-2" href="#">Terms and Conditions</a> and <a className="font-medium text-primary underline underline-offset-2" href="#">Privacy Policy</a>.
                                    </span>
                                </label>
                            </div>

                            <div className="flex-1 min-h-[40px]"></div>

                            <div className="pb-8 pt-4 sticky bottom-0 bg-background-light z-20">
                                <button 
                                    type="submit"
                                    disabled={!agreed}
                                    className="w-full h-14 rounded-xl bg-gradient-to-r from-primary to-[#0aa857] hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2 group shadow-lg shadow-primary/25 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <span className="text-white font-bold text-lg tracking-wide">Complete Registration</span>
                                    <span className="material-symbols-outlined text-white group-hover:translate-x-1 transition-transform">check_circle</span>
                                </button>
                            </div>
                        </form>
                    </main>
                </div>
            );
        }

        // Login Screen Component - Firebase Integrated
        function LoginScreen({ onLogin }) {
            const [email, setEmail] = useState('');
            const [password, setPassword] = useState('');
            const [loading, setLoading] = useState(false);
            const [error, setError] = useState('');
            const [showPassword, setShowPassword] = useState(false);
            const [showRegistration, setShowRegistration] = useState(false);

            const handleLogin = async (e) => {
                e.preventDefault();
                setLoading(true);
                setError('');

                try {
                    // Try Firebase authentication first
                    const firebaseResult = await driverFirebaseAuth.signInWithEmail(email, password);
                    
                    if (firebaseResult.success) {
                        localStorage.setItem('driver_token', firebaseResult.token);
                        localStorage.setItem('driver_data', JSON.stringify(firebaseResult.driver));
                        onLogin(firebaseResult.driver);
                        return;
                    }

                    // Fallback to legacy API if Firebase fails
                    const response = await fetch('/api/driver/login', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ email, password })
                    });

                    const data = await response.json();

                    if (data.success) {
                        console.log('✅ Legacy login successful:', data.driver);
                        console.log('👤 Driver name:', data.driver.name);
                        console.log('👤 Driver firstName:', data.driver.firstName);
                        
                        localStorage.setItem('driver_token', data.token);
                        localStorage.setItem('driver_data', JSON.stringify(data.driver));
                        onLogin(data.driver);
                    } else {
                        setError(data.error || 'Login failed');
                    }
                } catch (err) {
                    console.error('Login error:', err);
                    setError('Network error. Please try again.');
                }

                setLoading(false);
            };

            const quickLogin = (credentials) => {
                setEmail(credentials.email);
                setPassword(credentials.password);
            };

            if (showRegistration) {
                return <RegistrationFlow onComplete={(driver) => {
                    // Registration completed successfully - automatically log in the new driver
                    setShowRegistration(false);
                    onLogin(driver);
                }} onBack={() => setShowRegistration(false)} />;
            }

            return (
                <main className="w-full max-w-[400px] flex flex-col gap-6">
                    {/* Logo Section - Exact match */}
                    <div className="flex flex-col items-center justify-center pt-8 pb-4">
                        <div className="w-24 h-24 rounded-2xl bg-primary/10 flex items-center justify-center mb-4 shadow-sm border border-primary/20">
                            <div className="text-primary">
                                <span className="material-symbols-outlined text-[48px]">local_shipping</span>
                            </div>
                        </div>
                        <h1 className="text-text-main text-3xl font-extrabold tracking-tight text-center">Driver Login</h1>
                        <p className="text-text-secondary text-sm font-medium mt-2 text-center">Welcome back! Please enter your details.</p>
                    </div>

                    {error && (
                        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm">
                            {error}
                        </div>
                    )}

                    {/* Quick Login Buttons for Demo */}
                    <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-4">
                        <h4 className="text-blue-800 font-semibold text-sm mb-3 flex items-center gap-2">
                            <span className="material-symbols-outlined text-[16px]">speed</span>
                            Quick Demo Login
                        </h4>
                        <div className="grid grid-cols-1 gap-2">
                            <button 
                                type="button"
                                className="bg-blue-600 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors flex items-center justify-between"
                                onClick={() => quickLogin({ email: 'demo@external.com', password: 'demo123' })}
                            >
                                <span>Demo External Partner</span>
                                <span className="text-xs bg-blue-500 px-2 py-1 rounded">External</span>
                            </button>
                            <button 
                                type="button"
                                className="bg-green-600 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors flex items-center justify-between"
                                onClick={() => quickLogin({ email: 'rajesh.kumar@thuranth.com', password: 'driver123' })}
                            >
                                <span>Rajesh Kumar</span>
                                <span className="text-xs bg-green-500 px-2 py-1 rounded">Internal</span>
                            </button>
                        </div>
                        <p className="text-blue-600 text-xs mt-2">
                            💡 Use "Demo External Partner" to test package notifications as an external partner visible in dispatcher dashboard.
                        </p>
                    </div>

                    {/* Form Section - Exact match */}
                    <form className="flex flex-col gap-5 w-full" onSubmit={handleLogin}>
                        {/* Driver Email Field */}
                        <label className="flex flex-col gap-2">
                            <span className="text-text-main text-sm font-semibold ml-1">Email Address</span>
                            <div className="relative">
                                <input 
                                    className="form-input w-full rounded-xl border-input-border bg-white focus:border-primary focus:ring-primary h-14 pl-4 pr-4 text-base placeholder:text-text-secondary/70 transition-colors shadow-sm" 
                                    placeholder="Enter your email" 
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
                            className="w-full bg-primary hover:bg-primary-dark text-white font-bold h-14 rounded-xl text-lg shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 mt-2 disabled:opacity-50 disabled:cursor-not-allowed"
                            type="submit"
                            disabled={loading}
                        >
                            <span>{loading ? 'Signing In...' : 'Sign In'}</span>
                            {loading ? (
                                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                                <span className="material-symbols-outlined text-[20px]">login</span>
                            )}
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
                    <button 
                        className="w-full bg-white border-2 border-input-border text-text-main font-bold h-14 rounded-xl text-base transition-all hover:border-primary hover:text-primary active:scale-[0.98]"
                        onClick={() => setShowRegistration(true)}
                        type="button"
                    >
                        Register New Account
                    </button>

                    {/* Demo Credentials */}
                    <div className="mt-6">
                        <p className="text-xs text-text-secondary mb-3 text-center">
                            Demo Credentials:
                        </p>
                        <div className="flex flex-col gap-2">
                            <button
                                type="button"
                                onClick={() => quickLogin({ email: 'driver@thuranth.com', password: 'driver123' })}
                                className="p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm cursor-pointer hover:bg-gray-100 transition-colors text-left"
                            >
                                <div className="font-semibold">Demo Driver</div>
                                <div className="text-xs text-gray-500">driver@thuranth.com</div>
                            </button>
                        </div>
                    </div>

                    {/* Outdoor Readability Helper */}
                    <div className="mt-8 flex justify-center items-center gap-2 text-text-secondary opacity-60">
                        <span className="material-symbols-outlined text-[18px]">sunny</span>
                        <span className="text-xs font-medium">High contrast mode enabled</span>
                    </div>
                </main>
            );
        }

        // Registration Flow Component - Firebase Integrated
        function RegistrationFlow({ onComplete, onBack }) {
            const [currentStep, setCurrentStep] = useState(0); // Start with Firebase Auth step
            const [formData, setFormData] = useState({});
            const [loading, setLoading] = useState(false);
            const [error, setError] = useState('');

            const handleFirebaseAuthNext = (data) => {
                setFormData(data);
                setCurrentStep(1); // Go to step 2 (Personal Details)
            };

            const handleStep2Next = (data) => {
                setFormData({...formData, ...data});
                setCurrentStep(2); // Go to step 1 (Vehicle Details)
            };

            const handleStep1Next = (data) => {
                setFormData({...formData, ...data});
                setCurrentStep(3); // Go to step 3 (Verification)
            };

            const handleStep3Complete = async (data) => {
                setLoading(true);
                setError('');
                
                try {
                    const completeData = { ...formData, ...data };
                    
                    // Create Firebase account with user-provided credentials
                    const firebaseResult = await driverFirebaseAuth.createDriverAccount(
                        completeData.email, 
                        completeData.password, 
                        completeData
                    );
                    
                    if (firebaseResult.success) {
                        console.log('✅ Firebase registration completed:', firebaseResult.driver);
                        
                        // Now register the driver in the backend system for full functionality
                        try {
                            const backendRegistration = await fetch('/api/driver/register', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                    firebaseUid: firebaseResult.driver.uid,
                                    email: completeData.email,
                                    fullName: completeData.fullName,
                                    phoneNumber: completeData.phoneNumber,
                                    vehicleNumber: completeData.vehicleNumber,
                                    vehicleType: completeData.vehicleType,
                                    registrationDoc: completeData.registrationDoc,
                                    verified: completeData.verified,
                                    // Don't send large base64 images - just indicate they were uploaded
                                    licensePlatePhoto: completeData.licensePlatePhoto ? 'uploaded' : null,
                                    licenseFront: completeData.licenseFront ? 'uploaded' : null,
                                    licenseBack: completeData.licenseBack ? 'uploaded' : null
                                })
                            });

                            const backendResult = await backendRegistration.json();
                            
                            if (backendResult.success) {
                                console.log('✅ Backend registration completed:', backendResult.driver);
                                
                                // Combine Firebase and backend data for complete driver profile
                                const completeDriver = {
                                    // Start with Firebase data
                                    uid: firebaseResult.driver.uid,
                                    firebaseUid: firebaseResult.driver.uid,
                                    email: firebaseResult.driver.email,
                                    fullName: firebaseResult.driver.fullName,
                                    // Override with backend data (which has the ID)
                                    ...backendResult.driver,
                                    // Ensure all required fields are present with proper mapping
                                    id: backendResult.driver.id, // Critical: Use backend driver ID
                                    name: backendResult.driver.name || backendResult.driver.fullName || firebaseResult.driver.fullName,
                                    firstName: backendResult.driver.name ? backendResult.driver.name.split(' ')[0] : (backendResult.driver.fullName || firebaseResult.driver.fullName || '').split(' ')[0],
                                    lastName: backendResult.driver.name ? backendResult.driver.name.split(' ').slice(1).join(' ') : (backendResult.driver.fullName || firebaseResult.driver.fullName || '').split(' ').slice(1).join(' '),
                                    // Status flags
                                    backendRegistered: true,
                                    canReceiveNotifications: true,
                                    canAcceptPackages: true
                                };
                                
                                console.log('🎉 Complete driver registration successful!');
                                console.log('👤 Final driver data:', completeDriver);
                                console.log('🆔 Driver ID:', completeDriver.id);
                                console.log('👤 Driver name:', completeDriver.name);
                                console.log('👤 Driver firstName:', completeDriver.firstName);
                                
                                // Store complete driver data
                                localStorage.setItem('driver_token', firebaseResult.token);
                                localStorage.setItem('driver_data', JSON.stringify(completeDriver));
                                
                                onComplete(completeDriver);
                            } else {
                                console.warn('⚠️ Backend registration failed, using Firebase only');
                                console.error('Backend error:', backendResult.error);
                                
                                // Create a temporary ID for Firebase-only drivers
                                const tempId = 'temp-driver-' + Date.now();
                                
                                // Still allow login with Firebase data, but with limited functionality
                                const limitedDriver = {
                                    ...firebaseResult.driver,
                                    id: tempId, // Add temporary ID so UI doesn't break
                                    name: firebaseResult.driver.fullName || firebaseResult.driver.name,
                                    firstName: (firebaseResult.driver.fullName || '').split(' ')[0],
                                    lastName: (firebaseResult.driver.fullName || '').split(' ').slice(1).join(' '),
                                    backendRegistered: false,
                                    canReceiveNotifications: false,
                                    canAcceptPackages: false
                                };
                                
                                localStorage.setItem('driver_token', firebaseResult.token);
                                localStorage.setItem('driver_data', JSON.stringify(limitedDriver));
                                console.log('⚠️ Using limited driver profile:', limitedDriver);
                                onComplete(limitedDriver);
                            }
                        } catch (backendError) {
                            console.error('❌ Backend registration error:', backendError);
                            
                            // Create a temporary ID for Firebase-only drivers
                            const tempId = 'temp-driver-' + Date.now();
                            
                            // Still allow login with Firebase data
                            const limitedDriver = {
                                ...firebaseResult.driver,
                                id: tempId, // Add temporary ID so UI doesn't break
                                name: firebaseResult.driver.fullName || firebaseResult.driver.name,
                                firstName: (firebaseResult.driver.fullName || '').split(' ')[0],
                                lastName: (firebaseResult.driver.fullName || '').split(' ').slice(1).join(' '),
                                backendRegistered: false,
                                canReceiveNotifications: false,
                                canAcceptPackages: false
                            };
                            
                            localStorage.setItem('driver_token', firebaseResult.token);
                            localStorage.setItem('driver_data', JSON.stringify(limitedDriver));
                            console.log('⚠️ Using limited driver profile due to backend error:', limitedDriver);
                            onComplete(limitedDriver);
                        }
                    } else {
                        setError(firebaseResult.error);
                    }
                } catch (err) {
                    console.error('❌ Registration error:', err);
                    setError('Registration failed. Please try again.');
                }
                
                setLoading(false);
            };

            const handleBack = () => {
                if (currentStep === 0) {
                    onBack();
                } else {
                    setCurrentStep(currentStep - 1);
                }
            };

            if (loading) {
                return (
                    <div className="bg-background-light min-h-screen flex items-center justify-center">
                        <div className="text-center">
                            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                            <p className="text-text-main font-semibold">Creating your driver account...</p>
                            <p className="text-text-secondary text-sm mt-2">Setting up Firebase authentication and backend profile</p>
                            <div className="mt-4 bg-blue-50 border border-blue-200 rounded-xl p-4 max-w-sm">
                                <div className="flex items-center gap-2 mb-2">
                                    <span className="material-symbols-outlined text-blue-600 text-[16px]">info</span>
                                    <span className="text-blue-800 font-semibold text-xs">Registration Steps</span>
                                </div>
                                <ul className="text-blue-700 text-xs space-y-1">
                                    <li>✅ Creating Firebase account</li>
                                    <li>🔄 Registering in backend system</li>
                                    <li>⏳ Setting up notifications</li>
                                    <li>⏳ Enabling package acceptance</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                );
            }

            // Firebase Auth -> Step 2 -> Step 1 -> Step 3 (as requested)
            if (currentStep === 0) {
                return <FirebaseAuthStep onNext={handleFirebaseAuthNext} onBack={handleBack} error={error} />;
            } else if (currentStep === 1) {
                return <RegistrationStep2 onNext={handleStep2Next} onBack={handleBack} error={error} />;
            } else if (currentStep === 2) {
                return <RegistrationStep1 onNext={handleStep1Next} onBack={handleBack} formData={formData} error={error} />;
            } else {
                return <RegistrationStep3 onComplete={handleStep3Complete} onBack={handleBack} formData={formData} error={error} />;
            }
        }

        // Daily Task Page Component - Based on driver_login_4 design
        function DailyTaskPage({ driver, onLogout }) {
            const [notifications, setNotifications] = useState([]);
            const [showNotification, setShowNotification] = useState(false);
            const [currentNotification, setCurrentNotification] = useState(null);
            const [loading, setLoading] = useState(true);
            const [currentScreen, setCurrentScreen] = useState('dashboard');

            useEffect(() => {
                // Ensure driver has required fields
                if (!driver) {
                    console.error('❌ No driver data provided to DailyTaskPage');
                    return;
                }

                if (!driver.id) {
                    console.error('❌ Driver data is incomplete - missing ID:', driver);
                    console.log('Available driver fields:', Object.keys(driver));
                    return;
                }

                console.log('🚀 DailyTaskPage initialized for driver:', driver.name || driver.fullName);
                console.log('📊 Driver ID:', driver.id);
                console.log('👤 Driver firstName:', driver.firstName);
                console.log('👤 Driver name field:', driver.name);
                
                fetchData();
                
                // Initialize real-time connection only if driver ID exists
                if (driver.id && driver.id !== 'undefined') {
                    realTimeService.connect(driver.id);
                    
                    // Subscribe to real-time events
                    realTimeService.subscribe('newParcel', (parcel) => {
                        console.log('🆕 New parcel available:', parcel);
                        setCurrentNotification(parcel);
                        setShowNotification(true);
                        fetchData(); // Refresh data
                    });
                    
                    realTimeService.subscribe('parcelAssigned', (data) => {
                        console.log('✅ Parcel assigned:', data);
                        fetchData(); // Refresh data
                    });
                    
                    realTimeService.subscribe('blockchainUpdate', (data) => {
                        console.log('🔗 Blockchain update:', data);
                        // Update UI with blockchain confirmation
                    });
                    
                    realTimeService.subscribe('dispatcherMessage', (message) => {
                        console.log('📨 Dispatcher message:', message);
                        // Show dispatcher message
                    });
                } else {
                    console.warn('⚠️ WebSocket connection skipped - invalid driver ID');
                }
                
                // Fallback polling
                const interval = setInterval(fetchData, 15000);
                
                return () => {
                    clearInterval(interval);
                    if (driver.id && driver.id !== 'undefined') {
                        realTimeService.disconnect();
                    }
                };
            }, [driver]);

            const fetchData = async () => {
                try {
                    // Fetch parcels from warehouse
                    const parcelsResponse = await fetch('/api/warehouse/parcels');
                    const parcelsData = await parcelsResponse.json();
                    
                    if (parcelsData.success) {
                        const availableParcels = (parcelsData.parcels || [])
                            .filter(parcel => parcel.status === 'AVAILABLE_FOR_LAST_MILE' || parcel.status === 'AVAILABLE')
                            .map(parcel => ({
                                id: parcel.id,
                                parcelId: parcel.id,
                                trackingNumber: parcel.trackingNumber,
                                parcelDetails: {
                                    sizeCategory: parcel.sizeCategory,
                                    weight: parcel.weight,
                                    deliveryZone: 'Zone A',
                                    pickupLocation: 'Warehouse',
                                    pickupAddress: 'Main Distribution Center',
                                    recipientName: parcel.recipientName || 'Customer',
                                    recipientAddress: parcel.recipientAddress || '123 Main St',
                                    recipientPhone: parcel.recipientPhone || '+1234567890'
                                },
                                createdAt: parcel.createdAt,
                                status: 'PENDING',
                                blockchainHash: parcel.blockchainHash,
                                custodyChain: parcel.custodyChain || []
                            }));
                        
                        // Show notification if new parcel arrives
                        if (availableParcels.length > notifications.length && notifications.length > 0) {
                            const newParcel = availableParcels[availableParcels.length - 1];
                            setCurrentNotification(newParcel);
                            setShowNotification(true);
                            
                            // Track new parcel on blockchain
                            await trackParcelOnBlockchain(newParcel, 'NOTIFICATION_SENT');
                        }
                        
                        setNotifications(availableParcels);
                    }
                    setLoading(false);
                } catch (err) {
                    console.error('Error fetching data:', err);
                    setLoading(false);
                }
            };

            const trackParcelOnBlockchain = async (parcel, action) => {
                try {
                    const blockchainData = {
                        trackingId: parcel.trackingNumber,
                        action: action,
                        driverId: driver.id,
                        driverName: driver.fullName || driver.name,
                        timestamp: new Date().toISOString(),
                        location: 'Driver Mobile App',
                        parcelDetails: parcel.parcelDetails
                    };

                    // Send to blockchain service
                    const response = await fetch('/api/blockchain/track-parcel', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(blockchainData)
                    });

                    if (response.ok) {
                        const result = await response.json();
                        console.log('✅ Blockchain tracking successful:', result);
                    }
                } catch (error) {
                    console.error('❌ Blockchain tracking failed:', error);
                }
            };

            const handleNotificationResponse = async (parcelId, response) => {
                try {
                    if (response === 'ACCEPT') {
                        // Update parcel assignment
                        const apiResponse = await fetch('/api/warehouse/parcels/' + parcelId + '/assign', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ 
                                driverId: driver.id,
                                driverName: driver.fullName || driver.name,
                                driverEmail: driver.email
                            })
                        });

                        if (apiResponse.ok) {
                            // Track acceptance on blockchain
                            await trackParcelOnBlockchain(currentNotification, 'ACCEPTED_BY_DRIVER');
                            
                            // Update local state
                            await fetchData();
                            
                            // Show success message
                            console.log('✅ Parcel accepted and tracked on blockchain');
                        }
                    } else if (response === 'ESCALATE') {
                        // Track escalation on blockchain
                        await trackParcelOnBlockchain(currentNotification, 'ESCALATED_BY_DRIVER');
                        console.log('📈 Parcel escalated and tracked on blockchain');
                    }
                    
                    setShowNotification(false);
                    setCurrentNotification(null);
                } catch (err) {
                    console.error('Error responding to notification:', err);
                }
            };

            if (showNotification && currentNotification) {
                return (
                    <NewDeliveryNotification 
                        notification={currentNotification}
                        onAccept={(parcelId) => handleNotificationResponse(parcelId, 'ACCEPT')}
                        onEscalate={(parcelId) => handleNotificationResponse(parcelId, 'ESCALATE')}
                    />
                );
            }

            // Screen routing
            if (currentScreen === 'profile') {
                return (
                    <DriverProfile 
                        driver={driver} 
                        onBack={() => setCurrentScreen('dashboard')} 
                        onLogout={onLogout}
                    />
                );
            }

            if (currentScreen === 'ai-assistant') {
                return (
                    <AISupportAssistant 
                        onBack={() => setCurrentScreen('dashboard')}
                    />
                );
            }

            if (currentScreen === 'location-details') {
                return (
                    <LocationDetails 
                        onBack={() => setCurrentScreen('dashboard')}
                    />
                );
            }

            if (currentScreen === 'voice-call') {
                return (
                    <VoiceAICall 
                        onBack={() => setCurrentScreen('dashboard')}
                        onEndCall={() => setCurrentScreen('dashboard')}
                    />
                );
            }

            return (
                <div className="bg-background-light text-text-main font-display antialiased min-h-screen relative pb-24">
                    {/* Header */}
                    <header className="pt-8 px-5 pb-6 bg-white sticky top-0 z-20 shadow-sm bg-opacity-95 backdrop-blur-sm">
                        <div className="flex justify-between items-center mb-6">
                            <button 
                                className="flex items-center gap-3"
                                onClick={() => setCurrentScreen('profile')}
                            >
                                <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden border-2 border-white shadow-sm">
                                    <div className="w-full h-full bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center">
                                        <span className="material-symbols-outlined text-white text-[20px]">person</span>
                                    </div>
                                </div>
                                <div>
                                    <p className="text-xs text-text-secondary font-semibold uppercase tracking-wide">Driver</p>
                                    <p className="text-sm font-bold text-text-main leading-none">
                                        {driver.firstName || (driver.name && driver.name.split(' ')[0]) || (driver.fullName && driver.fullName.split(' ')[0]) || 'Driver'}
                                    </p>
                                </div>
                            </button>
                            <button 
                                className="w-10 h-10 flex items-center justify-center rounded-full bg-gray-50 text-text-main hover:bg-gray-100 transition-colors relative"
                                onClick={() => {
                                    if (notifications.length > 0) {
                                        alert('You have ' + notifications.length + ' notification(s). Check the dashboard for available packages.');
                                    } else {
                                        alert('No notifications at the moment.');
                                    }
                                }}
                            >
                                <span className="material-symbols-outlined">notifications</span>
                                {notifications.length > 0 && (
                                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                                        {notifications.length}
                                    </span>
                                )}
                            </button>
                        </div>

                        {/* Main Card */}
                        <div className="bg-gradient-to-br from-primary to-primary-dark rounded-3xl p-6 text-white shadow-lg relative overflow-hidden">
                            <div className="absolute -right-4 -top-4 w-32 h-32 bg-white opacity-10 rounded-full blur-2xl"></div>
                            <h1 className="text-2xl font-bold mb-1">
                                Good Morning, {driver.firstName || (driver.name && driver.name.split(' ')[0]) || (driver.fullName && driver.fullName.split(' ')[0]) || 'Driver'}!
                            </h1>
                            <p className="text-emerald-50 text-sm font-medium mb-6">Ready to hit the road?</p>
                            <div className="flex items-end gap-3 mb-2">
                                <span className="text-5xl font-extrabold tracking-tight">{notifications.length}</span>
                                <span className="text-lg font-medium text-emerald-100 mb-1.5">Deliveries Available</span>
                            </div>
                            <div className="w-full bg-black/10 h-1.5 rounded-full mt-4 overflow-hidden">
                                <div className="bg-white h-full rounded-full w-[15%]"></div>
                            </div>
                            <div className="flex justify-between mt-2 text-xs font-medium text-emerald-100">
                                <span>2 Completed</span>
                                <span>85% Battery</span>
                            </div>
                        </div>
                    </header>

                    {/* Main Content */}
                    <main className="px-5 relative">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-lg font-bold text-text-main">Today's Route</h2>
                            <button className="text-xs font-bold text-primary bg-primary/10 px-3 py-1.5 rounded-full">Map View</button>
                        </div>

                        {/* Timeline */}
                        <div className="relative flex flex-col gap-6">
                            {/* Timeline line */}
                            <div className="absolute left-6 top-10 bottom-0 w-0.5 bg-gray-200 z-0"></div>
                            
                            {/* Current Task */}
                            <div className="relative z-10">
                                <div className="flex gap-4">
                                    <div className="flex flex-col items-center flex-shrink-0 w-12 pt-1">
                                        <div className="w-6 h-6 rounded-full bg-primary border-[3px] border-white shadow-md z-10 animate-pulse"></div>
                                        <div className="mt-2 px-1.5 py-0.5 bg-primary text-white text-[10px] font-bold rounded shadow-sm">NOW</div>
                                    </div>
                                    <div className="flex-1 bg-white rounded-2xl p-5 shadow-sm border border-gray-100 transform transition-all active:scale-[0.99]">
                                        <div className="flex justify-between items-start mb-2">
                                            <span className="inline-flex items-center gap-1 text-xs font-bold text-purple-600 bg-purple-50 px-2 py-1 rounded-md">
                                                <span className="material-symbols-outlined text-[14px]">package_2</span>
                                                #D-392
                                            </span>
                                            <span className="text-xs font-semibold text-text-secondary bg-gray-50 px-2 py-1 rounded">10:30 AM</span>
                                        </div>
                                        <h3 className="text-xl font-extrabold text-text-main leading-tight mb-1">1248 Oakwood Ave</h3>
                                        <p className="text-text-secondary text-sm font-medium mb-4">Apt 4B • Leave at front door</p>
                                        <div className="grid grid-cols-4 gap-2">
                                            <button 
                                                className="col-span-3 bg-text-main text-white h-12 rounded-xl text-sm font-bold shadow-lg shadow-gray-200 flex items-center justify-center gap-2 hover:bg-gray-800 transition-colors"
                                                onClick={() => setCurrentScreen('location-details')}
                                            >
                                                <span className="material-symbols-outlined text-[20px]">navigation</span>
                                                Start Navigation
                                            </button>
                                            <button 
                                                className="col-span-1 bg-green-50 text-primary border border-green-100 h-12 rounded-xl flex items-center justify-center hover:bg-green-100 transition-colors"
                                                onClick={() => setCurrentScreen('voice-call')}
                                            >
                                                <span className="material-symbols-outlined">call</span>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Next Task */}
                            <div className="relative z-10">
                                <div className="flex gap-4">
                                    <div className="flex flex-col items-center flex-shrink-0 w-12 pt-2">
                                        <div className="w-4 h-4 rounded-full bg-white border-[3px] border-purple-600 shadow-sm z-10"></div>
                                    </div>
                                    <div className="flex-1 bg-white/60 backdrop-blur-sm rounded-xl p-4 border border-gray-100">
                                        <div className="flex justify-between items-start mb-1">
                                            <span className="text-xs font-bold text-text-secondary">#D-393</span>
                                            <span className="text-xs font-medium text-text-secondary">~10:55 AM</span>
                                        </div>
                                        <h3 className="text-lg font-bold text-text-main opacity-90">852 Maple Drive</h3>
                                        <p className="text-text-secondary text-sm">Suite 200 • Signature Required</p>
                                    </div>
                                </div>
                            </div>

                            {/* Future Task */}
                            <div className="relative z-10">
                                <div className="flex gap-4">
                                    <div className="flex flex-col items-center flex-shrink-0 w-12 pt-2">
                                        <div className="w-4 h-4 rounded-full bg-white border-[3px] border-gray-300 shadow-sm z-10"></div>
                                    </div>
                                    <div className="flex-1 bg-white/40 rounded-xl p-4 border border-transparent">
                                        <div className="flex justify-between items-start mb-1">
                                            <span className="text-xs font-bold text-gray-400">#D-394</span>
                                            <span className="text-xs font-medium text-gray-400">~11:15 AM</span>
                                        </div>
                                        <h3 className="text-lg font-bold text-gray-600">44 Pine Street</h3>
                                        <p className="text-gray-400 text-sm">Gate Code: 1234</p>
                                    </div>
                                </div>
                            </div>

                            {/* More stops indicator */}
                            <div className="flex gap-4 opacity-50">
                                <div className="flex flex-col items-center flex-shrink-0 w-12">
                                    <div className="w-1 h-1 rounded-full bg-gray-300 mb-1"></div>
                                    <div className="w-1 h-1 rounded-full bg-gray-300 mb-1"></div>
                                    <div className="w-1 h-1 rounded-full bg-gray-300"></div>
                                </div>
                                <div className="py-1">
                                    <span className="text-sm font-medium text-gray-400">{notifications.length > 3 ? (notifications.length - 3) + ' more stops...' : 'All stops shown'}</span>
                                </div>
                            </div>
                        </div>
                    </main>

                    {/* Floating AI Assistant Button */}
                    <div className="fixed bottom-6 right-6 z-50">
                        <button 
                            className="group relative flex items-center justify-center w-16 h-16 bg-purple-600 hover:bg-purple-700 text-white rounded-2xl shadow-lg transition-all duration-300 hover:scale-105 active:scale-95"
                            onClick={() => setCurrentScreen('ai-assistant')}
                        >
                            <span className="material-symbols-outlined text-[32px]">smart_toy</span>
                            <span className="absolute top-0 right-0 -mt-1 -mr-1 w-4 h-4 bg-red-500 rounded-full border-2 border-white"></span>
                            <span className="absolute right-full mr-4 bg-gray-900 text-white text-xs font-bold px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                                Ask AI Assistant
                            </span>
                        </button>
                    </div>
                </div>
            );
        }

        // Driver Profile Component - Based on driver_profile design
        function DriverProfile({ driver, onBack, onLogout }) {
            return (
                <div className="bg-background-light min-h-screen font-display flex flex-col items-center">
                    <div className="relative w-full max-w-md mx-auto flex flex-col min-h-screen overflow-hidden bg-background-light">
                        {/* Top App Bar */}
                        <div className="flex items-center px-4 py-3 justify-between sticky top-0 z-10 bg-background-light/90 backdrop-blur-md">
                            <button 
                                className="flex size-10 shrink-0 items-center justify-center rounded-full active:bg-black/5 cursor-pointer transition-colors"
                                onClick={onBack}
                            >
                                <span className="material-symbols-outlined text-text-main text-[24px]">arrow_back</span>
                            </button>
                            <h2 className="text-text-main text-lg font-bold leading-tight tracking-[-0.015em]">Driver Profile</h2>
                            <div className="size-10 shrink-0"></div>
                        </div>

                        {/* Profile Header */}
                        <div className="flex flex-col items-center pt-4 pb-6 px-4">
                            <div className="relative mb-4">
                                <div className="bg-gradient-to-br from-primary to-primary-dark rounded-full h-32 w-32 shadow-lg ring-4 ring-primary/20 flex items-center justify-center">
                                    <span className="material-symbols-outlined text-white text-[64px]">person</span>
                                </div>
                                <div className="absolute bottom-1 right-1 bg-primary text-white rounded-full p-1.5 border-4 border-background-light shadow-sm">
                                    <span className="material-symbols-outlined text-[16px] font-bold block">check</span>
                                </div>
                            </div>
                            <h1 className="text-text-main text-2xl font-bold leading-tight mb-1 text-center">
                                {driver.firstName || driver.name || 'Alex Driver'}
                            </h1>
                            <p className="text-text-secondary text-sm font-medium text-center bg-primary/10 px-3 py-1 rounded-full">
                                ID: #{driver.id || '8839-L'}
                            </p>
                        </div>

                        {/* Stats Section */}
                        <div className="px-4 pb-6 w-full">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="flex flex-col gap-2 rounded-2xl p-5 bg-white shadow-sm border border-gray-100">
                                    <div className="flex items-center gap-2 text-text-secondary mb-1">
                                        <span className="material-symbols-outlined text-[20px]">local_shipping</span>
                                        <span className="text-xs font-semibold uppercase tracking-wider">Completed</span>
                                    </div>
                                    <p className="text-text-main text-3xl font-extrabold leading-none">1,248</p>
                                    <p className="text-xs text-gray-500 mt-1">Total Deliveries</p>
                                </div>
                                <div className="flex flex-col gap-2 rounded-2xl p-5 bg-white shadow-sm border border-gray-100">
                                    <div className="flex items-center gap-2 text-purple-600 mb-1">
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
                            <button className="flex items-center gap-4 p-4 rounded-xl bg-white active:scale-[0.99] transition-transform shadow-sm border border-gray-100 w-full text-left group">
                                <div className="flex items-center justify-center rounded-lg bg-primary/10 text-primary-dark shrink-0 size-12 group-hover:bg-primary group-hover:text-white transition-colors">
                                    <span className="material-symbols-outlined text-[24px]">directions_car</span>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-text-main text-base font-semibold truncate">Vehicle Information</p>
                                    <p className="text-sm text-gray-500 truncate">Ford Transit Connect • XJ-92-KL</p>
                                </div>
                                <span className="material-symbols-outlined text-gray-400">chevron_right</span>
                            </button>

                            {/* App Settings */}
                            <button className="flex items-center gap-4 p-4 rounded-xl bg-white active:scale-[0.99] transition-transform shadow-sm border border-gray-100 w-full text-left group">
                                <div className="flex items-center justify-center rounded-lg bg-purple-600/10 text-purple-600 shrink-0 size-12 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                                    <span className="material-symbols-outlined text-[24px]">settings</span>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-text-main text-base font-semibold truncate">App Settings</p>
                                    <p className="text-sm text-gray-500 truncate">Notifications, Navigation preferences</p>
                                </div>
                                <span className="material-symbols-outlined text-gray-400">chevron_right</span>
                            </button>

                            {/* Help & Support */}
                            <button className="flex items-center gap-4 p-4 rounded-xl bg-white active:scale-[0.99] transition-transform shadow-sm border border-gray-100 w-full text-left group">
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
        function AISupportAssistant({ onBack }) {
            const [messages, setMessages] = useState([
                {
                    id: 1,
                    type: 'ai',
                    text: 'Hello! I noticed heavy traffic on Route 4. Would you like me to find a faster alternative?',
                    timestamp: 'Today, 10:23 AM'
                },
                {
                    id: 2,
                    type: 'driver',
                    text: 'Yes, please check for routes avoiding the construction zone.'
                },
                {
                    id: 3,
                    type: 'ai',
                    text: 'Checking... I found a route via Pine St. that saves 8 minutes. Rerouting now.',
                    hasMap: true
                }
            ]);
            const [inputText, setInputText] = useState('');

            const sendMessage = () => {
                if (inputText.trim()) {
                    setMessages([...messages, {
                        id: messages.length + 1,
                        type: 'driver',
                        text: inputText
                    }]);
                    setInputText('');
                }
            };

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
                            <div key={message.id} className={'flex items-end gap-3 w-full ' + (message.type === 'driver' ? 'justify-end' : '')}>
                                {message.type === 'ai' && (
                                    <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center border border-gray-200 shadow-sm shrink-0">
                                        <span className="material-symbols-outlined text-purple-600 text-[20px]">smart_toy</span>
                                    </div>
                                )}
                                
                                <div className={'flex flex-1 flex-col gap-1 items-' + (message.type === 'driver' ? 'end' : 'start') + ' max-w-[85%]'}>
                                    <p className={'text-text-secondary text-[13px] font-medium leading-normal ' + (message.type === 'driver' ? 'mr-1 text-right' : 'ml-1')}>
                                        {message.type === 'ai' ? 'AI Assistant' : 'You'}
                                    </p>
                                    <div className={'text-base font-normal leading-normal rounded-xl ' + (message.type === 'driver' ? 'rounded-br-sm bg-emerald-500 text-white shadow-md' : 'rounded-bl-sm bg-purple-50 text-text-main shadow-sm') + ' px-4 py-3'}>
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
                                                <button className="bg-emerald-500 text-white px-3 py-1.5 text-xs font-bold rounded-lg">Start</button>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {message.type === 'driver' && (
                                    <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center border border-gray-200 shadow-sm shrink-0">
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
                            {['Where is my next stop?', 'Report Delay', 'Call Support'].map((chip) => (
                                <button 
                                    key={chip}
                                    className="flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-full border border-gray-200 bg-white hover:bg-gray-50 px-4 transition-colors shadow-sm"
                                    onClick={() => setInputText(chip)}
                                >
                                    <span className="text-text-main text-sm font-medium leading-normal whitespace-nowrap">{chip}</span>
                                </button>
                            ))}
                        </div>

                        {/* Text Input */}
                        <div className="flex flex-col items-center justify-center px-4 pt-2 pb-2 gap-4">
                            <div className="w-full relative flex items-center">
                                <input 
                                    className="w-full bg-white text-text-main rounded-full border-0 py-3 pl-4 pr-12 ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-purple-600 shadow-sm placeholder:text-gray-400" 
                                    placeholder="Type a message..." 
                                    type="text"
                                    value={inputText}
                                    onChange={(e) => setInputText(e.target.value)}
                                    onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                                />
                                <button 
                                    className="absolute right-2 p-2 text-purple-600 hover:bg-purple-600/10 rounded-full transition-colors"
                                    onClick={sendMessage}
                                >
                                    <span className="material-symbols-outlined">send</span>
                                </button>
                            </div>

                            {/* Hold to Speak Button */}
                            <div className="relative w-full flex justify-center items-center mt-2 group">
                                <div className="absolute w-20 h-20 bg-purple-600/20 rounded-full animate-ping opacity-0 group-active:opacity-100"></div>
                                <div className="absolute w-24 h-24 bg-purple-600/10 rounded-full animate-ping delay-75 opacity-0 group-active:opacity-100"></div>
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

        // Location Details Component - Based on location_details design
        function LocationDetails({ onBack }) {
            return (
                <div className="bg-background-dark text-white font-display overflow-hidden h-screen w-full relative">
                    {/* Full Screen Map Background */}
                    <div className="absolute inset-0 z-0 bg-gray-900 w-full h-full bg-cover bg-center" style={{backgroundImage: 'linear-gradient(45deg, #1a1a2e 25%, #16213e 25%, #16213e 50%, #1a1a2e 50%, #1a1a2e 75%, #16213e 75%, #16213e)'}}>
                        <div className="absolute inset-0 opacity-30 pointer-events-none" style={{backgroundImage: 'radial-gradient(#2bee6c 1px, transparent 1px)', backgroundSize: '40px 40px'}}></div>
                    </div>

                    {/* Top UI Layer */}
                    <div className="absolute top-0 left-0 w-full z-10 flex flex-col pointer-events-none">
                        <div className="absolute inset-0 h-32 bg-gradient-to-b from-background-dark/90 to-transparent -z-10"></div>
                        
                        {/* Navbar */}
                        <div className="flex items-center justify-between px-5 pt-12 pb-4 pointer-events-auto">
                            <button 
                                className="flex items-center justify-center size-11 rounded-full bg-background-dark/60 backdrop-blur-md text-white border border-white/10 hover:bg-background-dark/80 transition-colors"
                                onClick={onBack}
                            >
                                <span className="material-symbols-outlined">arrow_back</span>
                            </button>
                            <div className="flex items-center gap-2 px-4 py-2 bg-background-dark/80 backdrop-blur-md rounded-full border border-white/10 shadow-lg">
                                <span className="w-2 h-2 bg-primary rounded-full animate-pulse"></span>
                                <span className="text-sm font-bold tracking-wide text-primary">En Route</span>
                            </div>
                            <button className="flex items-center justify-center size-11 rounded-full bg-background-dark/60 backdrop-blur-md text-white border border-white/10 hover:bg-background-dark/80 transition-colors">
                                <span className="material-symbols-outlined">menu</span>
                            </button>
                        </div>
                    </div>

                    {/* Map Controls */}
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 z-10 flex flex-col gap-3 pointer-events-auto">
                        <div className="flex flex-col rounded-xl overflow-hidden shadow-xl border border-white/10 bg-background-dark/80 backdrop-blur-md">
                            <button className="flex size-12 items-center justify-center text-white hover:bg-white/10 border-b border-white/10">
                                <span className="material-symbols-outlined">add</span>
                            </button>
                            <button className="flex size-12 items-center justify-center text-white hover:bg-white/10">
                                <span className="material-symbols-outlined">remove</span>
                            </button>
                        </div>
                        <button className="flex size-12 items-center justify-center rounded-xl bg-background-dark/80 backdrop-blur-md text-primary shadow-xl border border-white/10 hover:bg-white/10 transition-colors">
                            <span className="material-symbols-outlined">near_me</span>
                        </button>
                    </div>

                    {/* Bottom Card */}
                    <div className="absolute bottom-0 inset-x-0 z-20 p-4 pb-8 flex flex-col items-end pointer-events-none">
                        {/* AI Assistant FAB */}
                        <div className="mb-4 pointer-events-auto w-full flex justify-end">
                            <button className="group flex items-center justify-center h-14 bg-indigo-600 text-white rounded-full shadow-lg shadow-indigo-600/40 pr-6 pl-4 gap-3 transition-all hover:scale-105 hover:bg-indigo-500 active:scale-95">
                                <div className="bg-white/20 rounded-full p-1">
                                    <span className="material-symbols-outlined text-[20px]">smart_toy</span>
                                </div>
                                <span className="font-bold text-base tracking-wide">Ask Assistant</span>
                            </button>
                        </div>

                        {/* Main Card */}
                        <div className="w-full bg-white rounded-2xl shadow-2xl shadow-black/50 border border-white/5 overflow-hidden pointer-events-auto relative">
                            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-indigo-600 to-primary"></div>
                            <div className="p-5 flex flex-col gap-6">
                                {/* Destination Info */}
                                <div className="flex gap-4 items-start">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="material-symbols-outlined text-indigo-600 text-[18px]">location_on</span>
                                            <span className="text-indigo-600 text-xs font-bold uppercase tracking-wider">Next Destination</span>
                                        </div>
                                        <h2 className="text-2xl font-extrabold text-gray-900 truncate leading-tight">450 Townsend St</h2>
                                        <p className="text-gray-500 text-sm font-medium mt-1 truncate">Unit 4B • San Francisco, CA 94107</p>
                                    </div>
                                    <div className="size-16 rounded-lg bg-gray-200 bg-cover bg-center shrink-0 border border-gray-100 shadow-inner flex items-center justify-center">
                                        <span className="material-symbols-outlined text-gray-400 text-[32px]">apartment</span>
                                    </div>
                                </div>

                                {/* Stats Grid */}
                                <div className="grid grid-cols-3 gap-2">
                                    <div className="bg-gray-50 rounded-lg p-2.5 flex flex-col items-center justify-center border border-gray-100">
                                        <span className="text-primary font-bold text-lg leading-none">12</span>
                                        <span className="text-[10px] uppercase font-bold text-gray-400 mt-1">Min Left</span>
                                    </div>
                                    <div className="bg-gray-50 rounded-lg p-2.5 flex flex-col items-center justify-center border border-gray-100">
                                        <span className="text-gray-900 font-bold text-lg leading-none">3.2</span>
                                        <span className="text-[10px] uppercase font-bold text-gray-400 mt-1">Miles</span>
                                    </div>
                                    <div className="bg-gray-50 rounded-lg p-2.5 flex flex-col items-center justify-center border border-gray-100">
                                        <span className="text-gray-900 font-bold text-lg leading-none">10:42</span>
                                        <span className="text-[10px] uppercase font-bold text-gray-400 mt-1">ETA</span>
                                    </div>
                                </div>

                                {/* Action Buttons */}
                                <div className="flex flex-col gap-3">
                                    <button className="w-full h-14 bg-primary hover:bg-primary-dark text-white font-extrabold text-lg rounded-xl shadow-lg flex items-center justify-center gap-3 transition-transform active:scale-[0.98]">
                                        <span className="material-symbols-outlined text-[26px]">check_circle</span>
                                        Arrived
                                    </button>
                                    <button className="w-full h-12 bg-transparent border-2 border-gray-200 text-gray-700 font-bold text-sm rounded-xl flex items-center justify-center gap-2 hover:bg-gray-50 transition-colors">
                                        <span className="material-symbols-outlined text-[20px]">map</span>
                                        Open in External Maps
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

        // Voice AI Call Component - Based on voice_ai_call design
        function VoiceAICall({ onBack, onEndCall }) {
            const [callDuration, setCallDuration] = useState(252); // 4:12 in seconds
            const [isMuted, setIsMuted] = useState(false);
            const [isSpeaker, setIsSpeaker] = useState(true);

            useEffect(() => {
                const interval = setInterval(() => {
                    setCallDuration(prev => prev + 1);
                }, 1000);
                return () => clearInterval(interval);
            }, []);

            const formatTime = (seconds) => {
                const mins = Math.floor(seconds / 60);
                const secs = seconds % 60;
                return mins.toString().padStart(2, '0') + ':' + secs.toString().padStart(2, '0');
            };

            return (
                <div className="bg-background-dark font-display">
                    <div className="relative flex h-screen w-full flex-col overflow-hidden bg-background-dark">
                        {/* Top App Bar */}
                        <div className="flex items-center p-4 pt-6 pb-2 justify-between z-10">
                            <button 
                                className="text-white flex size-12 shrink-0 items-center justify-center rounded-full hover:bg-white/10"
                                onClick={onBack}
                            >
                                <span className="material-symbols-outlined text-3xl">expand_more</span>
                            </button>
                            <h2 className="text-white text-lg font-bold leading-tight tracking-[-0.015em] flex-1 text-center pr-12">Ongoing Call</h2>
                        </div>

                        {/* Main Content */}
                        <div className="flex-1 flex flex-col items-center justify-center w-full px-6">
                            {/* Avatar with Pulse */}
                            <div className="relative mb-8">
                                <div className="absolute inset-0 animate-ping">
                                    <div className="w-32 h-32 rounded-full border-2 border-purple-600 opacity-20"></div>
                                </div>
                                <div className="absolute -inset-2 animate-ping" style={{animationDelay: '0.5s'}}>
                                    <div className="w-36 h-36 rounded-full border-2 border-purple-500 opacity-10"></div>
                                </div>
                                <div className="relative z-10 size-32 rounded-full overflow-hidden shadow-2xl ring-4 ring-white/10 bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center">
                                    <span className="material-symbols-outlined text-white text-6xl drop-shadow-md">smart_toy</span>
                                </div>
                            </div>

                            {/* Name and Status */}
                            <h1 className="text-white tracking-tight text-3xl font-bold leading-tight text-center mb-2">PDCP AI Assistant</h1>
                            <p className="text-gray-400 text-lg font-medium leading-normal text-center bg-white/5 px-4 py-1 rounded-full">
                                {formatTime(callDuration)}
                            </p>
                        </div>

                        {/* Controls */}
                        <div className="w-full pb-10 px-6">
                            {/* Secondary Actions */}
                            <div className="flex items-center justify-center gap-6 mb-10 w-full max-w-sm mx-auto">
                                <button 
                                    className="flex flex-col items-center gap-2 group"
                                    onClick={() => setIsMuted(!isMuted)}
                                >
                                    <div className={'flex items-center justify-center size-16 rounded-full transition-transform active:scale-95 ' + (isMuted ? 'bg-red-500 text-white' : 'bg-gray-700 text-white')}>
                                        <span className="material-symbols-outlined text-[28px]">{isMuted ? 'mic_off' : 'mic'}</span>
                                    </div>
                                    <span className="text-sm font-medium text-gray-300">{isMuted ? 'Unmute' : 'Mute'}</span>
                                </button>

                                <button className="flex flex-col items-center gap-2 group">
                                    <div className="flex items-center justify-center size-16 rounded-full bg-gray-700 text-white transition-transform active:scale-95">
                                        <span className="material-symbols-outlined text-[28px]">keyboard</span>
                                    </div>
                                    <span className="text-sm font-medium text-gray-300">Keypad</span>
                                </button>

                                <button 
                                    className="flex flex-col items-center gap-2 group"
                                    onClick={() => setIsSpeaker(!isSpeaker)}
                                >
                                    <div className={'flex items-center justify-center size-16 rounded-full transition-transform active:scale-95 ' + (isSpeaker ? 'bg-white text-black' : 'bg-gray-700 text-white')}>
                                        <span className="material-symbols-outlined text-[28px]">volume_up</span>
                                    </div>
                                    <span className="text-sm font-medium text-gray-300">Speaker</span>
                                </button>
                            </div>

                            {/* End Call Button */}
                            <div className="flex justify-center w-full">
                                <button 
                                    className="flex w-full max-w-sm cursor-pointer items-center justify-center overflow-hidden rounded-full h-16 px-8 bg-red-500 text-white hover:bg-red-600 transition-colors shadow-lg active:scale-[0.98]"
                                    onClick={onEndCall}
                                >
                                    <span className="material-symbols-outlined mr-3 text-3xl">call_end</span>
                                    <span className="text-xl font-bold tracking-wide">End Call</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

        // Real-time WebSocket integration for live updates
        class RealTimeService {
            constructor() {
                this.ws = null;
                this.reconnectAttempts = 0;
                this.maxReconnectAttempts = 5;
                this.reconnectDelay = 1000;
                this.listeners = new Map();
            }

            connect(driverId) {
                // Validate driver ID before connecting
                if (!driverId || driverId === 'undefined' || driverId === 'null') {
                    console.error('❌ Cannot connect WebSocket: Invalid driver ID:', driverId);
                    this.startPolling();
                    return;
                }

                try {
                    // Use WebSocket for real-time updates
                    const wsUrl = 'ws://localhost:3001/ws/driver/' + driverId;
                    console.log('🔗 Attempting WebSocket connection to:', wsUrl);
                    this.ws = new WebSocket(wsUrl);
                    
                    this.ws.onopen = () => {
                        console.log('🔗 WebSocket connected for real-time updates');
                        this.reconnectAttempts = 0;
                        
                        // Send driver status
                        this.send({
                            type: 'DRIVER_ONLINE',
                            driverId: driverId,
                            timestamp: new Date().toISOString()
                        });
                    };
                    
                    this.ws.onmessage = (event) => {
                        try {
                            const data = JSON.parse(event.data);
                            this.handleMessage(data);
                        } catch (error) {
                            console.error('❌ WebSocket message parse error:', error);
                        }
                    };
                    
                    this.ws.onclose = () => {
                        console.log('🔌 WebSocket disconnected');
                        this.attemptReconnect(driverId);
                    };
                    
                    this.ws.onerror = (error) => {
                        console.error('❌ WebSocket error:', error);
                    };
                    
                } catch (error) {
                    console.error('❌ WebSocket connection failed:', error);
                    // Fallback to polling
                    this.startPolling();
                }
            }

            handleMessage(data) {
                console.log('📨 Real-time message received:', data);
                
                switch (data.type) {
                    case 'NEW_PARCEL_AVAILABLE':
                        this.notifyListeners('newParcel', data.parcel);
                        break;
                    case 'PARCEL_ASSIGNED':
                        this.notifyListeners('parcelAssigned', data);
                        break;
                    case 'PARCEL_STATUS_UPDATE':
                        this.notifyListeners('statusUpdate', data);
                        break;
                    case 'DISPATCHER_MESSAGE':
                        this.notifyListeners('dispatcherMessage', data.message);
                        break;
                    case 'BLOCKCHAIN_UPDATE':
                        this.notifyListeners('blockchainUpdate', data);
                        break;
                    default:
                        console.log('Unknown message type:', data.type);
                }
            }

            send(data) {
                if (this.ws && this.ws.readyState === WebSocket.OPEN) {
                    this.ws.send(JSON.stringify(data));
                }
            }

            subscribe(event, callback) {
                if (!this.listeners.has(event)) {
                    this.listeners.set(event, []);
                }
                this.listeners.get(event).push(callback);
            }

            unsubscribe(event, callback) {
                if (this.listeners.has(event)) {
                    const callbacks = this.listeners.get(event);
                    const index = callbacks.indexOf(callback);
                    if (index > -1) {
                        callbacks.splice(index, 1);
                    }
                }
            }

            notifyListeners(event, data) {
                if (this.listeners.has(event)) {
                    this.listeners.get(event).forEach(callback => {
                        try {
                            callback(data);
                        } catch (error) {
                            console.error('❌ Listener callback error:', error);
                        }
                    });
                }
            }

            attemptReconnect(driverId) {
                if (this.reconnectAttempts < this.maxReconnectAttempts) {
                    this.reconnectAttempts++;
                    console.log('🔄 Attempting to reconnect (' + this.reconnectAttempts + '/' + this.maxReconnectAttempts + ')...');
                    
                    setTimeout(() => {
                        this.connect(driverId);
                    }, this.reconnectDelay * this.reconnectAttempts);
                } else {
                    console.log('❌ Max reconnection attempts reached, falling back to polling');
                    this.startPolling();
                }
            }

            startPolling() {
                // Fallback polling mechanism
                setInterval(() => {
                    this.notifyListeners('poll', { timestamp: new Date().toISOString() });
                }, 10000);
            }

            disconnect() {
                if (this.ws) {
                    this.ws.close();
                    this.ws = null;
                }
            }
        }

        // Initialize real-time service instance
        const realTimeService = new RealTimeService();

        // New Delivery Notification Component - Enhanced with Blockchain
        function NewDeliveryNotification({ notification, onAccept, onEscalate }) {
            const [blockchainStatus, setBlockchainStatus] = useState('pending');
            
            useEffect(() => {
                // Check blockchain status
                if (notification.blockchainHash) {
                    setBlockchainStatus('confirmed');
                } else {
                    setBlockchainStatus('pending');
                }
            }, [notification]);

            return (
                <div className="bg-gray-100 min-h-screen flex items-center justify-center font-display">
                    <div className="relative w-full max-w-md bg-white h-[100dvh] md:h-[844px] md:rounded-3xl shadow-2xl overflow-hidden flex flex-col">
                        {/* Blockchain Status Indicator */}
                        <div className="absolute top-4 right-4 z-40">
                            <div className={'px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 ' + (blockchainStatus === 'confirmed' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800')}>
                                <span className="material-symbols-outlined text-[14px]">
                                    {blockchainStatus === 'confirmed' ? 'verified' : 'pending'}
                                </span>
                                {blockchainStatus === 'confirmed' ? 'Blockchain Verified' : 'Blockchain Pending'}
                            </div>
                        </div>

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
                                    {notification.parcelDetails?.pickupLocation || 'Spice Garden'}
                                </p>
                                <p className="text-base text-gray-500 font-medium mt-1">
                                    {notification.parcelDetails?.pickupAddress || 'Indiranagar, Bangalore'}
                                </p>
                                <div className="flex gap-2 mt-2">
                                    <span className="px-2.5 py-1 bg-gray-100 rounded-md text-[11px] font-bold text-gray-500 uppercase tracking-wide">
                                        {notification.parcelDetails?.sizeCategory || 'Restaurant'}
                                    </span>
                                    {notification.trackingNumber && (
                                        <span className="px-2.5 py-1 bg-blue-100 rounded-md text-[11px] font-bold text-blue-600 uppercase tracking-wide">
                                            #{notification.trackingNumber}
                                        </span>
                                    )}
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
                                    {notification.parcelDetails?.recipientAddress || '80 Feet Rd'}
                                </p>
                                <p className="text-base text-gray-500 font-medium mt-1">
                                    {notification.parcelDetails?.recipientName || 'Koramangala, Bangalore'}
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

                            {/* Blockchain Info */}
                            {notification.blockchainHash && (
                                <div className="mt-4 bg-blue-50 border border-blue-100 rounded-2xl p-4">
                                    <div className="flex items-center gap-2 mb-2">
                                        <span className="material-symbols-outlined text-blue-600 text-[18px]">link</span>
                                        <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">Blockchain Verified</span>
                                    </div>
                                    <p className="text-xs text-blue-800 font-mono break-all">
                                        {notification.blockchainHash}
                                    </p>
                                </div>
                            )}
                        </div>
                        
                        <div className="absolute bottom-0 left-0 w-full h-48 bg-gradient-to-t from-white via-white/95 to-transparent pointer-events-none z-20"></div>
                        
                        <div className="absolute bottom-10 left-0 w-full px-8 z-30 flex items-end justify-center gap-10">
                            <div className="flex flex-col items-center gap-3">
                                <button 
                                    className="w-16 h-16 rounded-full bg-purple-deep text-white shadow-lg shadow-purple-900/10 active:scale-90 transition-all hover:bg-purple-800 flex items-center justify-center hover:shadow-xl"
                                    onClick={() => onEscalate(notification.parcelId)}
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
                
                console.log('🔍 App loading - checking stored data:');
                console.log('Token:', token ? 'Present' : 'Not found');
                console.log('Driver data:', driverData ? 'Present' : 'Not found');
                
                if (token && driverData) {
                    try {
                        const parsedDriver = JSON.parse(driverData);
                        console.log('✅ Loaded driver from storage:', parsedDriver);
                        console.log('Driver name:', parsedDriver.name);
                        console.log('Driver firstName:', parsedDriver.firstName);
                        console.log('Driver email:', parsedDriver.email);
                        setDriver(parsedDriver);
                    } catch (err) {
                        console.error('❌ Error parsing stored driver data:', err);
                        localStorage.removeItem('driver_token');
                        localStorage.removeItem('driver_data');
                    }
                }
                
                setLoading(false);
            }, []);

            const handleLogin = (driverData) => {
                console.log('🔑 Login successful with driver data:', driverData);
                console.log('Driver name:', driverData.name);
                console.log('Driver firstName:', driverData.firstName);
                console.log('Driver email:', driverData.email);
                setDriver(driverData);
            };

            const handleLogout = () => {
                console.log('🚪 Logging out driver');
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
                // Ensure driver has minimum required fields
                driver.id ? (
                    <DailyTaskPage driver={driver} onLogout={handleLogout} />
                ) : (
                    <div className="bg-background-light min-h-screen flex items-center justify-center">
                        <div className="text-center p-6 max-w-md">
                            <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <span className="material-symbols-outlined text-yellow-600 text-[32px]">warning</span>
                            </div>
                            <h2 className="text-xl font-bold text-text-main mb-2">Registration In Progress</h2>
                            <p className="text-text-secondary mb-4">Your account is being set up. This usually takes a few seconds.</p>
                            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-4">
                                <p className="text-blue-800 text-sm">
                                    <strong>Debug Info:</strong><br/>
                                    Name: {driver.name || driver.fullName || 'Not set'}<br/>
                                    Email: {driver.email || 'Not set'}<br/>
                                    ID: {driver.id || 'Missing - this is the issue'}<br/>
                                    Backend: {driver.backendRegistered ? 'Connected' : 'Connecting...'}
                                </p>
                            </div>
                            <div className="flex gap-3">
                                <button 
                                    onClick={() => window.location.reload()}
                                    className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-dark transition-colors"
                                >
                                    Refresh Page
                                </button>
                                <button 
                                    onClick={handleLogout}
                                    className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300 transition-colors"
                                >
                                    Register Again
                                </button>
                            </div>
                        </div>
                    </div>
                )
            ) : (
                <LoginScreen onLogin={handleLogin} />
            );
        }

        const root = ReactDOM.createRoot(document.getElementById('root'));
        root.render(<App />);
    </script>
</body>
</html>
  `;
  
  res.send(html);
});

app.listen(PORT, () => {
  console.log(`🚛 Thuranth Driver Mobile App (NEW DESIGN) running on http://localhost:${PORT}`);
});