// Test WebSocket connection to verify it works
const WebSocket = require('ws');

const driverId = 'ext-driver-demo';
const wsUrl = `ws://localhost:3001/ws/driver/${driverId}`;

console.log('🧪 Testing WebSocket connection...');
console.log(`📡 Connecting to: ${wsUrl}`);

const ws = new WebSocket(wsUrl);

ws.on('open', () => {
  console.log('✅ WebSocket connection established!');
  
  // Send a test message
  ws.send(JSON.stringify({
    type: 'DRIVER_ONLINE',
    driverId: driverId,
    timestamp: new Date().toISOString()
  }));
  
  console.log('📤 Sent DRIVER_ONLINE message');
});

ws.on('message', (data) => {
  console.log('📨 Received message:', data.toString());
  
  // Close after receiving welcome message
  setTimeout(() => {
    console.log('✅ Test successful! Closing connection...');
    ws.close();
    process.exit(0);
  }, 1000);
});

ws.on('error', (error) => {
  console.error('❌ WebSocket error:', error.message);
  process.exit(1);
});

ws.on('close', () => {
  console.log('🔌 WebSocket connection closed');
});

// Timeout after 5 seconds
setTimeout(() => {
  console.error('❌ Connection timeout');
  ws.close();
  process.exit(1);
}, 5000);
