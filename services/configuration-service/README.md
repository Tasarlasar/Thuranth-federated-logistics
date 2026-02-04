# Configuration Management Service

The Configuration Management Service provides dynamic configuration management for the Thuranth platform with web-based interface, parameter validation, approval workflows, version history, and consistency checking.

## Features

### Core Functionality
- **Dynamic Configuration Management**: Create, read, update, and delete system configurations
- **Parameter Validation**: Business rule validation against configuration constraints
- **Approval Workflows**: Critical configurations require approval before changes are applied
- **Version History**: Complete audit trail of all configuration changes with rollback capability
- **Real-time Updates**: WebSocket-based real-time configuration change notifications

### Advanced Features
- **Configuration Templates**: Pre-defined configuration sets for different scenarios
- **Consistency Validation**: Cross-component consistency checking and violation detection
- **Web Interface**: Built-in web UI for configuration management
- **Category-based Organization**: Configurations organized by system component categories

## Architecture

### Components
- **ConfigurationService**: Core configuration CRUD operations
- **ValidationService**: Business rule and constraint validation
- **TemplateService**: Configuration template management
- **ChangeManagementService**: Approval workflow and change tracking
- **ConsistencyService**: System-wide consistency validation
- **ConfigurationGateway**: Real-time WebSocket communication
- **SeedingService**: Default configuration initialization

### Database Schema
- **configurations**: Core configuration data
- **configuration_changes**: Change history and approval tracking
- **configuration_templates**: Template definitions

## API Endpoints

### Configuration Management
```
GET    /api/v1/configurations                    # List all configurations
GET    /api/v1/configurations/:id               # Get specific configuration
GET    /api/v1/configurations/by-key/:category/:key  # Get by category and key
POST   /api/v1/configurations                   # Create new configuration
PUT    /api/v1/configurations/:id               # Update configuration
DELETE /api/v1/configurations/:id               # Delete configuration
GET    /api/v1/configurations/:id/history       # Get configuration history
POST   /api/v1/configurations/:id/rollback/:version  # Rollback to version
```

### Change Management
```
GET    /api/v1/configurations/changes/pending   # List pending changes
GET    /api/v1/configurations/changes/:changeId # Get specific change
POST   /api/v1/configurations/changes/:changeId/approve  # Approve change
POST   /api/v1/configurations/changes/:changeId/reject   # Reject change
GET    /api/v1/configurations/changes/history   # Get change history
POST   /api/v1/configurations/changes/:changeId/rollback # Rollback change
```

### Template Management
```
GET    /api/v1/configurations/templates         # List all templates
GET    /api/v1/configurations/templates/:id     # Get specific template
POST   /api/v1/configurations/templates         # Create new template
POST   /api/v1/configurations/templates/:id/apply  # Apply template
```

### System Operations
```
POST   /api/v1/configurations/validate-consistency  # Run consistency check
GET    /api/v1/configurations/health            # Health check
```

## Configuration Categories

### DECISION_ENGINE
- `MAX_ROUTE_DEVIATION_KM`: Maximum route deviation for consolidation
- `MIN_CONFIDENCE_SCORE`: Minimum confidence threshold
- `SLA_SAFETY_BUFFER_MINUTES`: SLA safety buffer
- `SHADOW_MODE_ENABLED`: Enable shadow mode testing

### TRUST_SCORE
- `MIN_TRUST_SCORE`: Minimum partner trust score
- `TRUST_SCORE_WEIGHTS`: Component weights for trust calculation
- `SCORE_UPDATE_FREQUENCY_HOURS`: Trust score recalculation frequency

### VEHICLE_CONSTRAINTS
- `MAX_WEIGHT_KG_2W/4W`: Weight limits by vehicle type
- `MAX_VOLUME_M3_2W/4W`: Volume limits by vehicle type

### SLA_MANAGEMENT
- `DEFAULT_SLA_HOURS`: Default SLA commitment
- `SLA_RISK_THRESHOLD_PERCENT`: Risk threshold for alerts

### NOTIFICATION
- `NOTIFICATION_RETRY_ATTEMPTS`: Retry attempts for notifications
- `NOTIFICATION_TIMEOUT_SECONDS`: Notification timeout

### BLOCKCHAIN
- `BLOCKCHAIN_RETRY_ATTEMPTS`: Blockchain operation retries
- `BLOCKCHAIN_TIMEOUT_SECONDS`: Blockchain operation timeout

### SYSTEM
- `LOG_LEVEL`: System logging level
- `MAX_CONCURRENT_REQUESTS`: Concurrent request limit

## Web Interface

Access the web interface at `http://localhost:3006/` when the service is running.

### Features
- **Configuration Browser**: View and filter configurations by category
- **Template Management**: Create and apply configuration templates
- **Change Approval**: Review and approve pending configuration changes
- **Consistency Checker**: Run system-wide consistency validation

## Usage Examples

### Creating a Configuration
```typescript
const config = {
  category: 'DECISION_ENGINE',
  key: 'MAX_ROUTE_DEVIATION_KM',
  value: 15,
  dataType: 'NUMBER',
  description: 'Maximum route deviation for consolidation',
  validation: [
    { type: 'MIN_VALUE', value: 0, message: 'Must be positive' },
    { type: 'MAX_VALUE', value: 50, message: 'Cannot exceed 50km' }
  ],
  requiresApproval: true
};

const result = await configurationService.createConfiguration(config, 'user123');
```

### Updating with Approval
```typescript
// For configurations requiring approval, this creates a pending change
const updated = await configurationService.updateConfiguration(
  'config-id',
  { value: 20 },
  'user123',
  'Increasing limit for peak season'
);

// Approve the change
await changeManagementService.approveChange('change-id', 'manager456');
```

### Running Consistency Check
```typescript
const result = await consistencyService.validateSystemConsistency();
console.log(`System consistent: ${result.isConsistent}`);
console.log(`Violations found: ${result.violations.length}`);
```

## Real-time Updates

Connect to WebSocket at `/configuration` namespace:

```javascript
const socket = io('/configuration');

// Subscribe to category updates
socket.emit('subscribe_to_category', { category: 'DECISION_ENGINE' });

// Listen for configuration changes
socket.on('configuration_changed', (data) => {
  console.log(`Configuration ${data.action}:`, data.configuration);
});

// Listen for change approvals
socket.on('change_approved', (data) => {
  console.log('Change approved:', data.change);
});
```

## Environment Variables

```bash
NODE_ENV=development
PORT=3006
DATABASE_URL=postgresql://user:pass@localhost:5432/thuranth_config
REDIS_URL=redis://localhost:6379
CORS_ORIGIN=http://localhost:3000
```

## Development

### Setup
```bash
npm install
npm run build
npm run test
```

### Running
```bash
npm run dev  # Development mode with hot reload
npm start    # Production mode
```

### Testing
```bash
npm run test        # Unit tests
npm run test:watch  # Watch mode
```

## Default Configurations

The service automatically seeds default configurations in development mode:
- Conservative and aggressive decision engine templates
- Standard trust score weights and thresholds
- Vehicle constraint limits by type
- SLA management defaults
- System operation parameters

## Consistency Rules

The system validates:
- **Cross-category relationships**: SLA buffers vs confidence thresholds
- **Vehicle constraints**: 2W limits < 4W limits
- **Trust score weights**: Must sum to 1.0
- **Business rules**: Values within acceptable ranges
- **Dependencies**: Required configurations exist

## Security

- Input validation on all configuration values
- Business rule enforcement
- Approval workflows for critical changes
- Audit logging of all modifications
- Version control with rollback capability