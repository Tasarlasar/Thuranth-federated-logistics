// Vercel Serverless Function - Configuration API
export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    if (req.method === 'GET') {
      // Mock configuration data
      const configuration = {
        consolidation: {
          enabled: true,
          maxDistance: 5,
          maxTimeWindow: 30,
          minSavings: 100,
          confidenceThreshold: 80
        },
        routing: {
          algorithm: 'OPTIMIZED',
          trafficConsideration: true,
          realTimeUpdates: true,
          maxDeviationPercent: 15
        },
        sla: {
          standardDeliveryHours: 24,
          expressDeliveryHours: 4,
          slaViolationThreshold: 90,
          alertThresholdMinutes: 60
        },
        notifications: {
          driverNotifications: true,
          customerNotifications: true,
          dispatcherAlerts: true,
          emailNotifications: false
        },
        performance: {
          targetConsolidationRate: 70,
          targetSlaCompliance: 95,
          targetCostSavings: 20,
          reportingInterval: 'DAILY'
        },
        system: {
          autoApprovalThreshold: 95,
          maxPendingDecisions: 50,
          dataRetentionDays: 90,
          backupFrequency: 'DAILY'
        }
      };

      return res.status(200).json({ configuration });
    }

    if (req.method === 'PUT') {
      // Mock configuration update
      const updatedConfig = req.body.configuration;
      
      // In a real implementation, you would save this to a database
      console.log('Configuration updated:', updatedConfig);
      
      return res.status(200).json({
        success: true,
        message: 'Configuration updated successfully',
        configuration: updatedConfig
      });
    }

    return res.status(405).json({
      success: false,
      error: 'Method not allowed'
    });

  } catch (error) {
    console.error('Configuration API Error:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Internal server error'
    });
  }
}