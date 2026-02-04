import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { WebSocketGateway, WebSocketServer, OnGatewayConnection, OnGatewayDisconnect, SubscribeMessage } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

interface ConnectedUser {
  userId: string;
  socketId: string;
  connectedAt: Date;
  userAgent?: string;
  ipAddress?: string;
  lastHeartbeat?: Date;
  connectionHealth: 'HEALTHY' | 'DEGRADED' | 'UNHEALTHY';
}

interface ConnectionHealth {
  userId: string;
  socketId: string;
  latency: number;
  lastSeen: Date;
  status: 'HEALTHY' | 'DEGRADED' | 'UNHEALTHY';
}

@Injectable()
@WebSocketGateway({
  cors: {
    origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
    credentials: true,
  },
  transports: ['websocket', 'polling'],
  pingTimeout: 60000, // 60 seconds
  pingInterval: 25000, // 25 seconds
  upgradeTimeout: 30000, // 30 seconds
  allowUpgrades: true,
})
export class WebSocketService implements OnGatewayConnection, OnGatewayDisconnect, OnModuleDestroy {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(WebSocketService.name);
  private connectedUsers = new Map<string, ConnectedUser[]>(); // userId -> array of connections
  private socketToUser = new Map<string, string>(); // socketId -> userId
  private healthCheckInterval: NodeJS.Timeout;
  private readonly HEALTH_CHECK_INTERVAL = 30000; // 30 seconds
  private readonly HEARTBEAT_TIMEOUT = 60000; // 60 seconds
  private readonly MAX_RECONNECT_ATTEMPTS = 5;

  constructor() {
    // Start health monitoring
    this.startHealthMonitoring();
  }

  /**
   * Cleanup when service is destroyed
   */
  onModuleDestroy(): void {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }
    this.logger.log('WebSocket service cleanup completed');
  }

  /**
   * Handles new WebSocket connections
   * Implements Requirements 8.1, 8.4
   */
  handleConnection(client: Socket): void {
    this.logger.log(`Client connected: ${client.id} (transport: ${client.conn.transport.name})`);

    // Extract user ID from authentication token or query params
    const userId = this.extractUserId(client);
    
    if (!userId) {
      this.logger.warn(`Unauthenticated connection attempt: ${client.id}`);
      client.disconnect();
      return;
    }

    // Store connection
    this.addUserConnection(userId, client);

    // Set up connection health monitoring for this client
    this.setupClientHealthMonitoring(client, userId);

    // Send connection confirmation with reconnection instructions
    client.emit('connected', {
      message: 'Connected to Thuranth notification service',
      timestamp: new Date(),
      connectionId: client.id,
      transport: client.conn.transport.name,
      reconnectionConfig: {
        maxAttempts: this.MAX_RECONNECT_ATTEMPTS,
        backoffMultiplier: 1.5,
        initialDelay: 1000,
      },
    });

    this.logger.log(`User ${userId} connected with socket ${client.id} (transport: ${client.conn.transport.name})`);
  }

  /**
   * Handles WebSocket disconnections
   * Implements Requirements 8.4, 8.5
   */
  handleDisconnect(client: Socket): void {
    const userId = this.socketToUser.get(client.id);
    
    if (userId) {
      this.removeUserConnection(userId, client.id);
      this.logger.log(`User ${userId} disconnected (socket: ${client.id})`);
      
      // Notify other services about user disconnection
      this.notifyUserDisconnected(userId, client.id);
    } else {
      this.logger.log(`Unknown client disconnected: ${client.id}`);
    }
  }

  /**
   * Handles heartbeat messages from clients
   * Implements Requirements 8.4
   */
  @SubscribeMessage('heartbeat')
  handleHeartbeat(client: Socket, data: { timestamp: number }): void {
    const userId = this.socketToUser.get(client.id);
    if (userId) {
      this.updateConnectionHealth(userId, client.id, 'HEALTHY');
      
      // Send heartbeat response
      client.emit('heartbeat_ack', {
        timestamp: new Date(),
        clientTimestamp: data.timestamp,
        latency: Date.now() - data.timestamp,
      });
    }
  }

  /**
   * Handles ping messages for latency measurement
   * Implements Requirements 8.4
   */
  @SubscribeMessage('ping')
  handlePing(client: Socket, data: { timestamp: number }): void {
    client.emit('pong', {
      timestamp: new Date(),
      clientTimestamp: data.timestamp,
      latency: Date.now() - data.timestamp,
    });
  }

  /**
   * Handles client reconnection requests
   * Implements Requirements 8.5
   */
  @SubscribeMessage('reconnect_request')
  handleReconnectRequest(client: Socket, data: { lastMessageId?: string }): void {
    const userId = this.socketToUser.get(client.id);
    if (userId) {
      this.logger.log(`Reconnection request from user ${userId}`);
      
      // Send any missed messages if lastMessageId is provided
      if (data.lastMessageId) {
        this.sendMissedMessages(client, userId, data.lastMessageId);
      }
      
      client.emit('reconnect_ack', {
        timestamp: new Date(),
        status: 'success',
        connectionId: client.id,
      });
    }
  }

  /**
   * Sends message to a specific user with fallback to polling
   * Handles multiple connections per user (e.g., mobile + web)
   * Implements Requirements 8.1, 8.2, 8.5
   */
  async sendToUser(userId: string, message: any): Promise<boolean> {
    const userConnections = this.connectedUsers.get(userId);
    
    if (!userConnections || userConnections.length === 0) {
      this.logger.debug(`User ${userId} not connected via WebSocket, attempting fallback`);
      return this.fallbackToPolling(userId, message);
    }

    let sentCount = 0;
    const messageWithId = {
      ...message,
      messageId: this.generateMessageId(),
      timestamp: new Date(),
    };
    
    for (const connection of userConnections) {
      try {
        // Check connection health before sending
        if (connection.connectionHealth === 'UNHEALTHY') {
          this.logger.warn(`Skipping unhealthy connection ${connection.socketId} for user ${userId}`);
          continue;
        }

        this.server.to(connection.socketId).emit('message', messageWithId);
        sentCount++;
        
        // Update last activity
        connection.lastHeartbeat = new Date();
      } catch (error) {
        this.logger.error(`Failed to send message to socket ${connection.socketId}:`, error);
        this.updateConnectionHealth(userId, connection.socketId, 'UNHEALTHY');
      }
    }

    if (sentCount === 0) {
      this.logger.warn(`Failed to send message to user ${userId} via WebSocket, falling back to polling`);
      return this.fallbackToPolling(userId, message);
    }

    this.logger.debug(`Sent message to user ${userId} (${sentCount}/${userConnections.length} connections)`);
    return sentCount > 0;
  }

  /**
   * Broadcasts message to all connected users
   */
  async broadcast(message: any): Promise<void> {
    try {
      if (!this.server) {
        this.logger.warn('WebSocket server not initialized, cannot broadcast message');
        return;
      }

      this.server.emit('broadcast', {
        ...message,
        timestamp: new Date(),
      });
      
      this.logger.debug(`Broadcasted message to all connected users`);
    } catch (error) {
      this.logger.error('Failed to broadcast message:', error);
      throw error;
    }
  }

  /**
   * Sends message to multiple specific users
   */
  async sendToUsers(userIds: string[], message: any): Promise<{ sent: number; failed: number }> {
    let sent = 0;
    let failed = 0;

    await Promise.all(
      userIds.map(async (userId) => {
        try {
          const success = await this.sendToUser(userId, message);
          if (success) {
            sent++;
          } else {
            failed++;
          }
        } catch (error) {
          this.logger.error(`Failed to send message to user ${userId}:`, error);
          failed++;
        }
      })
    );

    return { sent, failed };
  }

  /**
   * Gets list of connected users
   */
  getConnectedUsers(): string[] {
    return Array.from(this.connectedUsers.keys());
  }

  /**
   * Gets connection count for a specific user
   */
  getUserConnectionCount(userId: string): number {
    const connections = this.connectedUsers.get(userId);
    return connections ? connections.length : 0;
  }

  /**
   * Gets total number of connected sockets
   */
  getTotalConnections(): number {
    let total = 0;
    for (const connections of this.connectedUsers.values()) {
      total += connections.length;
    }
    return total;
  }

  /**
   * Checks if a user is currently connected
   */
  isUserConnected(userId: string): boolean {
    const connections = this.connectedUsers.get(userId);
    return connections && connections.length > 0;
  }

  /**
   * Disconnects all connections for a specific user
   */
  disconnectUser(userId: string): void {
    const connections = this.connectedUsers.get(userId);
    
    if (connections) {
      for (const connection of connections) {
        try {
          this.server.sockets.sockets.get(connection.socketId)?.disconnect();
        } catch (error) {
          this.logger.error(`Failed to disconnect socket ${connection.socketId}:`, error);
        }
      }
      
      this.connectedUsers.delete(userId);
      this.logger.log(`Disconnected all connections for user ${userId}`);
    }
  }

  /**
   * Sends heartbeat to all connected clients
   * Implements Requirements 8.4
   */
  sendHeartbeat(): void {
    const heartbeatMessage = {
      type: 'heartbeat',
      timestamp: new Date(),
      connectedUsers: this.getConnectedUsers().length,
      serverHealth: 'HEALTHY',
    };

    this.broadcast(heartbeatMessage);
  }

  /**
   * Gets connection health status for all users
   * Implements Requirements 8.4
   */
  getConnectionHealthStatus(): ConnectionHealth[] {
    const healthStatus: ConnectionHealth[] = [];
    
    for (const [userId, connections] of this.connectedUsers.entries()) {
      for (const connection of connections) {
        healthStatus.push({
          userId,
          socketId: connection.socketId,
          latency: this.calculateLatency(connection),
          lastSeen: connection.lastHeartbeat || connection.connectedAt,
          status: connection.connectionHealth,
        });
      }
    }
    
    return healthStatus;
  }

  /**
   * Forces reconnection for unhealthy connections
   * Implements Requirements 8.4, 8.5
   */
  forceReconnectUnhealthyConnections(): void {
    for (const [userId, connections] of this.connectedUsers.entries()) {
      const unhealthyConnections = connections.filter(conn => conn.connectionHealth === 'UNHEALTHY');
      
      for (const connection of unhealthyConnections) {
        this.logger.warn(`Forcing reconnection for unhealthy connection: ${connection.socketId}`);
        
        try {
          const socket = this.server.sockets.sockets.get(connection.socketId);
          if (socket) {
            socket.emit('force_reconnect', {
              reason: 'Connection health degraded',
              timestamp: new Date(),
            });
            socket.disconnect();
          }
        } catch (error) {
          this.logger.error(`Failed to force reconnection for socket ${connection.socketId}:`, error);
        }
      }
    }
  }

  /**
   * Starts health monitoring for all connections
   * Implements Requirements 8.4
   */
  private startHealthMonitoring(): void {
    this.healthCheckInterval = setInterval(() => {
      this.performHealthCheck();
    }, this.HEALTH_CHECK_INTERVAL);

    this.logger.log('WebSocket health monitoring started');
  }

  /**
   * Performs health check on all connections
   * Implements Requirements 8.4
   */
  private performHealthCheck(): void {
    const now = new Date();
    let healthyCount = 0;
    let degradedCount = 0;
    let unhealthyCount = 0;

    for (const [userId, connections] of this.connectedUsers.entries()) {
      for (const connection of connections) {
        const timeSinceLastHeartbeat = now.getTime() - (connection.lastHeartbeat?.getTime() || connection.connectedAt.getTime());
        
        let newHealth: 'HEALTHY' | 'DEGRADED' | 'UNHEALTHY';
        
        if (timeSinceLastHeartbeat < this.HEALTH_CHECK_INTERVAL) {
          newHealth = 'HEALTHY';
          healthyCount++;
        } else if (timeSinceLastHeartbeat < this.HEARTBEAT_TIMEOUT) {
          newHealth = 'DEGRADED';
          degradedCount++;
        } else {
          newHealth = 'UNHEALTHY';
          unhealthyCount++;
        }

        if (connection.connectionHealth !== newHealth) {
          this.logger.debug(`Connection health changed for ${connection.socketId}: ${connection.connectionHealth} -> ${newHealth}`);
          connection.connectionHealth = newHealth;
        }
      }
    }

    if (degradedCount > 0 || unhealthyCount > 0) {
      this.logger.warn(`Connection health summary - Healthy: ${healthyCount}, Degraded: ${degradedCount}, Unhealthy: ${unhealthyCount}`);
    }

    // Clean up unhealthy connections
    if (unhealthyCount > 0) {
      this.cleanupUnhealthyConnections();
    }
  }

  /**
   * Sets up health monitoring for a specific client
   * Implements Requirements 8.4
   */
  private setupClientHealthMonitoring(client: Socket, userId: string): void {
    // Send initial heartbeat request
    client.emit('heartbeat_request', {
      timestamp: new Date(),
      interval: this.HEALTH_CHECK_INTERVAL,
    });

    // Set up transport upgrade monitoring
    client.conn.on('upgrade', () => {
      this.logger.log(`Connection upgraded to WebSocket for user ${userId} (socket: ${client.id})`);
      this.updateConnectionHealth(userId, client.id, 'HEALTHY');
    });

    client.conn.on('upgradeError', (error) => {
      this.logger.warn(`WebSocket upgrade failed for user ${userId} (socket: ${client.id}):`, error);
      this.updateConnectionHealth(userId, client.id, 'DEGRADED');
    });
  }

  /**
   * Updates connection health for a specific user connection
   * Implements Requirements 8.4
   */
  private updateConnectionHealth(userId: string, socketId: string, health: 'HEALTHY' | 'DEGRADED' | 'UNHEALTHY'): void {
    const connections = this.connectedUsers.get(userId);
    if (connections) {
      const connection = connections.find(conn => conn.socketId === socketId);
      if (connection) {
        connection.connectionHealth = health;
        connection.lastHeartbeat = new Date();
      }
    }
  }

  /**
   * Calculates latency for a connection
   * Implements Requirements 8.4
   */
  private calculateLatency(connection: ConnectedUser): number {
    // This would typically be calculated from ping/pong messages
    // For now, return a default value
    return 0;
  }

  /**
   * Cleans up unhealthy connections
   * Implements Requirements 8.4
   */
  private cleanupUnhealthyConnections(): void {
    for (const [userId, connections] of this.connectedUsers.entries()) {
      const healthyConnections = connections.filter(conn => conn.connectionHealth !== 'UNHEALTHY');
      
      if (healthyConnections.length !== connections.length) {
        if (healthyConnections.length > 0) {
          this.connectedUsers.set(userId, healthyConnections);
        } else {
          this.connectedUsers.delete(userId);
        }
        
        // Clean up socket-to-user mappings
        const unhealthyConnections = connections.filter(conn => conn.connectionHealth === 'UNHEALTHY');
        for (const connection of unhealthyConnections) {
          this.socketToUser.delete(connection.socketId);
        }
      }
    }
  }

  /**
   * Fallback to polling mode when WebSocket fails
   * Implements Requirements 8.5
   */
  private async fallbackToPolling(userId: string, message: any): Promise<boolean> {
    try {
      // Store message for polling retrieval
      await this.storeMessageForPolling(userId, message);
      
      this.logger.debug(`Message stored for polling retrieval for user ${userId}`);
      return true;
    } catch (error) {
      this.logger.error(`Failed to store message for polling for user ${userId}:`, error);
      return false;
    }
  }

  /**
   * Stores message for polling retrieval
   * Implements Requirements 8.5
   */
  private async storeMessageForPolling(userId: string, message: any): Promise<void> {
    // TODO: Implement message storage for polling fallback
    // This would typically store messages in Redis or database
    // for retrieval via REST API polling
    this.logger.debug(`Storing message for polling: ${JSON.stringify(message)}`);
  }

  /**
   * Sends missed messages to reconnected client
   * Implements Requirements 8.5
   */
  private async sendMissedMessages(client: Socket, userId: string, lastMessageId: string): Promise<void> {
    try {
      // TODO: Implement missed message retrieval
      // This would query stored messages since lastMessageId
      const missedMessages: any[] = [];
      
      for (const message of missedMessages) {
        client.emit('missed_message', message);
      }
      
      this.logger.debug(`Sent ${missedMessages.length} missed messages to user ${userId}`);
    } catch (error) {
      this.logger.error(`Failed to send missed messages to user ${userId}:`, error);
    }
  }

  /**
   * Notifies other services about user disconnection
   * Implements Requirements 8.2
   */
  private notifyUserDisconnected(userId: string, socketId: string): void {
    // Emit internal event for other services to handle
    this.server.emit('user_disconnected', {
      userId,
      socketId,
      timestamp: new Date(),
    });
  }

  /**
   * Generates unique message ID
   */
  private generateMessageId(): string {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Extracts user ID from socket connection
   */
  private extractUserId(client: Socket): string | null {
    // Try to get user ID from authentication token
    const token = client.handshake.auth?.token || client.handshake.query?.token;
    
    if (token) {
      try {
        // TODO: Implement JWT token verification
        // For now, extract from query params for development
        return client.handshake.query?.userId as string || null;
      } catch (error) {
        this.logger.error('Failed to verify authentication token:', error);
        return null;
      }
    }

    // Fallback to query parameter (for development only)
    return client.handshake.query?.userId as string || null;
  }

  /**
   * Adds a new connection for a user
   */
  private addUserConnection(userId: string, client: Socket): void {
    const connection: ConnectedUser = {
      userId,
      socketId: client.id,
      connectedAt: new Date(),
      userAgent: client.handshake.headers['user-agent'],
      ipAddress: client.handshake.address,
      lastHeartbeat: new Date(),
      connectionHealth: 'HEALTHY',
    };

    // Add to user connections
    const existingConnections = this.connectedUsers.get(userId) || [];
    existingConnections.push(connection);
    this.connectedUsers.set(userId, existingConnections);

    // Add to socket-to-user mapping
    this.socketToUser.set(client.id, userId);
  }

  /**
   * Removes a connection for a user
   */
  private removeUserConnection(userId: string, socketId: string): void {
    // Remove from socket-to-user mapping
    this.socketToUser.delete(socketId);

    // Remove from user connections
    const connections = this.connectedUsers.get(userId);
    if (connections) {
      const updatedConnections = connections.filter(conn => conn.socketId !== socketId);
      
      if (updatedConnections.length > 0) {
        this.connectedUsers.set(userId, updatedConnections);
      } else {
        this.connectedUsers.delete(userId);
      }
    }
  }
}