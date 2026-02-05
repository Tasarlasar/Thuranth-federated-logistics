import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { DecisionCenter } from './pages/DecisionCenter';
import { VehicleMap } from './pages/VehicleMap';
import { Analytics } from './pages/Analytics';
import { Configuration } from './pages/Configuration';
import { Warehouse } from './pages/Warehouse';
import { FleetManagement } from './pages/FleetManagement';
import { Login } from './pages/Login';
import { useAuth } from './hooks/useAuth';
import { WebSocketProvider } from './providers/WebSocketProvider';

function App() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  return (
    <WebSocketProvider>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/decisions" element={<DecisionCenter />} />
          <Route path="/warehouse" element={<Warehouse />} />
          <Route path="/fleet" element={<FleetManagement />} />
          <Route path="/map" element={<VehicleMap />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/configuration" element={<Configuration />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Layout>
    </WebSocketProvider>
  );
}

export default App;