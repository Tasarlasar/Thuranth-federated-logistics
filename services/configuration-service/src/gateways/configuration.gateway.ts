import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { SystemConfiguration, ConfigurationChange } from '@thuranth/shared-types';

@WebSocketGateway({
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST'],
  },
  namespace: '/configuration',
})
export class ConfigurationGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(ConfigurationGateway.name);
  private connectedClients = new Map<string, Socket>();

  handleConnection(client: Socket) {
    this.connectedClients.set(client.id, client);
    this.logger.log(`Client connected: ${client.id}`);
    
    // Send connection confirmation
    client.emit('connected', { message: 'Connected to configuration service' });
  }

  handleDisconnect(client: Socket) {
    this.connectedClients.delete(client.id);
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('subscribe_to_category')
  handleSubscribeToCategory(
    @MessageBody() data: { category: string },
    @ConnectedSocket() client: Socket,
  ) {
    const room = `category_${data.category}`;
    client.join(room);
    this.logger.log(`Client ${client.id} subscribed to category: ${data.category}`);
    
    client.emit('subscription_confirmed', {
      category: data.category,
      message: `Subscribed to ${data.category} configuration updates`,
    });
  }

  @SubscribeMessage('unsubscribe_from_category')
  handleUnsubscribeFromCategory(
    @MessageBody() data: { category: string },
    @ConnectedSocket() client: Socket,
  ) {
    const room = `category_${data.category}`;
    client.leave(room);
    this.logger.log(`Client ${client.id} unsubscribed from category: ${data.category}`);
    
    client.emit('unsubscription_confirmed', {
      category: data.category,
      message: `Unsubscribed from ${data.category} configuration updates`,
    });
  }

  @SubscribeMessage('subscribe_to_changes')
  handleSubscribeToChanges(@ConnectedSocket() client: Socket) {
    client.join('configuration_changes');
    this.logger.log(`Client ${client.id} subscribed to configuration changes`);
    
    client.emit('subscription_confirmed', {
      type: 'changes',
      message: 'Subscribed to configuration change updates',
    });
  }

  @SubscribeMessage('get_connection_info')
  handleGetConnectionInfo(@ConnectedSocket() client: Socket) {
    client.emit('connection_info', {
      clientId: client.id,
      connectedAt: new Date().toISOString(),
      totalConnections: this.connectedClients.size,
    });
  }

  // Broadcast methods for service use
  broadcastConfigurationChange(
    action: 'CREATED' | 'UPDATED' | 'DELETED' | 'ROLLED_BACK',
    configuration: SystemConfiguration,
  ) {
    const event = 'configuration_changed';
    const payload = {
      action,
      configuration,
      timestamp: new Date().toISOString(),
    };

    // Broadcast to all clients
    this.server.emit(event, payload);

    // Broadcast to category-specific subscribers
    const categoryRoom = `category_${configuration.category}`;
    this.server.to(categoryRoom).emit('category_configuration_changed', payload);

    this.logger.log(`Broadcasted configuration change: ${action} ${configuration.category}.${configuration.key}`);
  }

  broadcastChangeApproval(change: ConfigurationChange) {
    const event = 'change_approved';
    const payload = {
      change,
      timestamp: new Date().toISOString(),
    };

    this.server.to('configuration_changes').emit(event, payload);
    this.logger.log(`Broadcasted change approval: ${change.id}`);
  }

  broadcastChangeRejection(change: ConfigurationChange) {
    const event = 'change_rejected';
    const payload = {
      change,
      timestamp: new Date().toISOString(),
    };

    this.server.to('configuration_changes').emit(event, payload);
    this.logger.log(`Broadcasted change rejection: ${change.id}`);
  }

  broadcastSystemStatus(status: 'HEALTHY' | 'DEGRADED' | 'DOWN', message?: string) {
    const event = 'system_status';
    const payload = {
      status,
      message,
      timestamp: new Date().toISOString(),
    };

    this.server.emit(event, payload);
    this.logger.log(`Broadcasted system status: ${status}`);
  }

  getConnectedClientsCount(): number {
    return this.connectedClients.size;
  }

  getConnectedClients(): string[] {
    return Array.from(this.connectedClients.keys());
  }
}