# Requirements Document

## Introduction

Thuranth is a B2B SaaS platform for last-mile logistics operations in India that reduces vehicle dispatches and carbon emissions by intelligently consolidating late/overflow parcels into vehicles already on the road. The system includes a blockchain trust layer for parcel custody tracking and a trust score engine for partner reputation management.

## Glossary

- **Decision_Engine**: Core algorithmic component that evaluates late parcels against active vehicles using hard constraints
- **Dispatcher_Web_App**: Desktop interface for operations managers to approve/override consolidation decisions
- **Driver_Mobile_App**: Mobile interface for delivery drivers to accept new stops and manage parcel custody
- **Blockchain_Trust_Layer**: Immutable parcel custody ledger using permissioned blockchain technology
- **Trust_Score_Engine**: Evidence-based partner reputation system that tracks performance metrics
- **No_New_Vehicle_Rule**: Core business rule that only assigns parcels if vehicle has spare capacity AND stays within time/distance thresholds AND maintains SLA safety
- **Late_Parcel**: Package that missed its original dispatch window and needs alternative delivery
- **Active_Vehicle**: Currently dispatched vehicle with potential spare capacity
- **SLA_Safety**: Time buffer to ensure delivery commitments are maintained
- **Parcel_Custody**: Legal and operational responsibility for parcel handling and delivery
- **Shadow_Mode**: Testing mode where decisions are logged but not executed
- **Hard_Constraints**: Non-negotiable limits including capacity, SLA safety, and deviation thresholds
- **Consolidation_Decision**: System recommendation to assign a late parcel to an active vehicle
- **Trust_Score**: Numerical reputation rating based on historical performance evidence

## Requirements

### Requirement 1: Decision Engine Core Logic

**User Story:** As an operations manager, I want the system to intelligently evaluate late parcels against active vehicles, so that I can reduce dispatches while maintaining service quality.

#### Acceptance Criteria

1. WHEN a late parcel is submitted for evaluation, THE Decision_Engine SHALL check all active vehicles for consolidation opportunities
2. WHEN evaluating a vehicle-parcel combination, THE Decision_Engine SHALL verify spare capacity exists
3. WHEN evaluating a vehicle-parcel combination, THE Decision_Engine SHALL ensure SLA safety margins are maintained
4. WHEN evaluating a vehicle-parcel combination, THE Decision_Engine SHALL verify route deviation stays within acceptable limits
5. IF any hard constraint fails, THEN THE Decision_Engine SHALL reject the consolidation opportunity
6. WHEN all constraints pass, THE Decision_Engine SHALL generate a consolidation recommendation with confidence score
7. WHEN operating in shadow mode, THE Decision_Engine SHALL log all decisions without executing them

### Requirement 2: Dispatcher Web Application

**User Story:** As a dispatcher, I want a desktop interface to review and approve consolidation decisions, so that I can maintain human oversight of the automated system.

#### Acceptance Criteria

1. WHEN the dispatcher logs in, THE Dispatcher_Web_App SHALL display a dashboard with pending consolidation decisions
2. WHEN viewing a consolidation decision, THE Dispatcher_Web_App SHALL show parcel details, vehicle information, and constraint analysis
3. WHEN a dispatcher approves a decision, THE Dispatcher_Web_App SHALL execute the consolidation and notify the driver
4. WHEN a dispatcher rejects a decision, THE Dispatcher_Web_App SHALL log the rejection reason and trigger alternative handling
5. WHEN a dispatcher overrides system constraints, THE Dispatcher_Web_App SHALL require justification and elevated permissions
6. WHEN displaying vehicle information, THE Dispatcher_Web_App SHALL show real-time location, capacity, and route status
7. THE Dispatcher_Web_App SHALL provide filtering and sorting capabilities for decision management

### Requirement 3: Driver Mobile Application (Assistive Design)

**User Story:** As a delivery driver, I want a mobile app that assists me with consolidated deliveries without controlling my route choices, so that I can efficiently handle additional stops while maintaining my independence and preferred working methods.

#### Acceptance Criteria

1. WHEN a consolidation is approved, THE Driver_Mobile_App SHALL notify the assigned driver with assistance request details including estimated impact (+X minutes, +Y km)
2. WHEN receiving an assistance notification, THE Driver_Mobile_App SHALL allow the driver to accept the additional stop OR escalate to dispatcher (no direct rejection option)
3. WHEN a driver accepts assistance, THE Driver_Mobile_App SHALL provide optional navigation assistance without route enforcement or monitoring
4. WHEN picking up a consolidated parcel, THE Driver_Mobile_App SHALL record custody transfer with timestamp and coarse location data only
5. WHEN delivering a consolidated parcel, THE Driver_Mobile_App SHALL capture delivery confirmation with optional photo/signature and recipient details
6. THE Driver_Mobile_App SHALL maintain offline capability for core custody tracking functions with local data integrity
7. WHEN connectivity is restored, THE Driver_Mobile_App SHALL sync all offline transactions to the central system
8. THE Driver_Mobile_App SHALL collect only minimal location data required for delivery confirmation and operational safety
9. THE Driver_Mobile_App SHALL provide clear data collection transparency with driver consent
10. THE Driver_Mobile_App SHALL offer optional one-tap feedback (road conditions, vehicle suitability) without penalties

### Requirement 4: Blockchain Trust Layer

**User Story:** As a compliance officer, I want immutable custody tracking for all parcels, so that we can provide transparent audit trails and build partner trust.

#### Acceptance Criteria

1. WHEN parcel custody changes hands, THE Blockchain_Trust_Layer SHALL record the transfer with cryptographic proof
2. WHEN a consolidation occurs, THE Blockchain_Trust_Layer SHALL log the decision rationale and approval chain
3. WHEN querying custody history, THE Blockchain_Trust_Layer SHALL provide complete immutable audit trail
4. THE Blockchain_Trust_Layer SHALL use permissioned blockchain with authorized node participation only
5. WHEN blockchain transactions fail, THE Blockchain_Trust_Layer SHALL maintain local backup and retry mechanisms
6. THE Blockchain_Trust_Layer SHALL provide APIs for external audit and compliance verification
7. WHEN generating custody reports, THE Blockchain_Trust_Layer SHALL include cryptographic verification of data integrity

### Requirement 5: Trust Score Engine

**User Story:** As a partnership manager, I want evidence-based trust scores for all partners, so that I can make informed decisions about collaboration levels.

#### Acceptance Criteria

1. WHEN a delivery is completed, THE Trust_Score_Engine SHALL update partner performance metrics
2. WHEN calculating trust scores, THE Trust_Score_Engine SHALL weight recent performance more heavily than historical data
3. WHEN a partner consistently meets SLAs, THE Trust_Score_Engine SHALL increase their trust score
4. WHEN a partner fails to meet commitments, THE Trust_Score_Engine SHALL decrease their trust score with appropriate penalties
5. THE Trust_Score_Engine SHALL provide transparent scoring methodology accessible to partners
6. WHEN trust scores change significantly, THE Trust_Score_Engine SHALL notify relevant stakeholders
7. THE Trust_Score_Engine SHALL maintain historical score trends for performance analysis

### Requirement 6: Vehicle Capacity Management

**User Story:** As a system administrator, I want accurate vehicle capacity tracking, so that consolidation decisions respect physical and regulatory limits.

#### Acceptance Criteria

1. WHEN a vehicle is dispatched, THE System SHALL record initial capacity allocation by weight and volume
2. WHEN evaluating consolidation opportunities, THE System SHALL verify remaining capacity against parcel requirements
3. WHEN capacity calculations include safety margins, THE System SHALL account for vehicle type constraints
4. FOR two-wheeler vehicles, THE System SHALL apply stricter capacity and deviation limits
5. FOR four-wheeler vehicles, THE System SHALL allow higher capacity utilization and route flexibility
6. WHEN capacity is updated, THE System SHALL immediately reflect changes in consolidation eligibility
7. THE System SHALL maintain audit logs of all capacity modifications and their sources

### Requirement 7: SLA Safety and Route Optimization

**User Story:** As a customer service manager, I want guaranteed SLA compliance for all deliveries, so that customer satisfaction is never compromised by consolidation.

#### Acceptance Criteria

1. WHEN calculating route deviations, THE System SHALL ensure original delivery commitments remain achievable
2. WHEN adding consolidated stops, THE System SHALL maintain minimum safety buffers for each delivery window
3. WHEN route optimization occurs, THE System SHALL prioritize SLA compliance over cost savings
4. IF route changes would risk SLA violations, THEN THE System SHALL reject the consolidation opportunity
5. THE System SHALL provide real-time SLA risk monitoring for all active routes
6. WHEN SLA risks are detected, THE System SHALL alert dispatchers and suggest mitigation actions
7. THE System SHALL maintain historical SLA performance metrics for continuous improvement

### Requirement 8: Real-time Communication and Updates

**User Story:** As an operations team member, I want real-time visibility into all system activities, so that I can respond quickly to changing conditions.

#### Acceptance Criteria

1. WHEN system state changes occur, THE System SHALL broadcast updates to all connected clients via WebSockets
2. WHEN vehicles report location updates, THE System SHALL immediately update consolidation eligibility calculations
3. WHEN drivers accept or reject consolidation requests, THE System SHALL notify dispatchers within 5 seconds
4. THE System SHALL maintain connection health monitoring and automatic reconnection for all real-time clients
5. WHEN real-time connections fail, THE System SHALL gracefully degrade to polling mode with user notification
6. THE System SHALL provide real-time dashboards showing system performance and utilization metrics
7. WHEN critical events occur, THE System SHALL send immediate notifications through multiple channels

### Requirement 9: Audit Logging and Compliance

**User Story:** As an audit manager, I want comprehensive logging of all system decisions and actions, so that we can demonstrate regulatory compliance and operational transparency.

#### Acceptance Criteria

1. WHEN any system decision is made, THE System SHALL log the decision with full context and rationale
2. WHEN user actions are performed, THE System SHALL record user identity, timestamp, and action details
3. WHEN data is modified, THE System SHALL maintain before/after snapshots for change tracking
4. THE System SHALL provide secure, tamper-evident log storage with retention policies
5. WHEN generating audit reports, THE System SHALL include decision trees and constraint evaluations
6. THE System SHALL support filtered log queries by time range, user, action type, and entity
7. WHEN compliance violations are detected, THE System SHALL automatically flag them for review

### Requirement 10: System Configuration and Administration

**User Story:** As a system administrator, I want flexible configuration management, so that I can adapt the system to changing business requirements without code changes.

#### Acceptance Criteria

1. THE System SHALL provide web-based configuration interface for constraint parameters
2. WHEN configuration changes are made, THE System SHALL validate them against business rules before applying
3. WHEN constraint parameters are updated, THE System SHALL immediately apply them to new evaluations
4. THE System SHALL maintain configuration version history with rollback capabilities
5. WHEN critical configurations change, THE System SHALL require approval workflows before activation
6. THE System SHALL provide configuration templates for different operational scenarios
7. THE System SHALL validate configuration consistency across all system components before deployment

### Requirement 11: Google Maps Integration and Data Privacy

**User Story:** As a driver, I want optional navigation assistance that respects my route choices and privacy, so that I can benefit from mapping technology without being monitored or controlled.

#### Acceptance Criteria

1. THE Driver_Mobile_App SHALL integrate Google Maps SDK for in-app map display with current location and destination markers only
2. THE Driver_Mobile_App SHALL provide "Open in Google Maps" functionality for full navigation in the native Google Maps app
3. THE Driver_Mobile_App SHALL use Directions API ONLY for displaying suggested routes without storing, comparing, or scoring actual routes taken
4. THE Driver_Mobile_App SHALL collect periodic coarse GPS pings with adjustable frequency for battery optimization
5. THE Driver_Mobile_App SHALL NOT implement route deviation detection, speed monitoring, or turn-by-turn compliance tracking
6. THE Driver_Mobile_App SHALL NOT store navigation telemetry or compare actual routes against suggested routes
7. THE Driver_Mobile_App SHALL clearly state data collection practices: "We collect only minimal location data required for delivery confirmation and operational safety. Navigation routes are never monitored or evaluated."
8. THE Driver_Mobile_App SHALL display this privacy statement in onboarding, settings, and driver consent flows
9. THE Driver_Mobile_App SHALL provide map preview functionality that is assistive only, showing traffic overview and suggested routes without enforcement
10. THE Driver_Mobile_App SHALL respect driver autonomy with clear messaging: "Navigation is optional. You may choose your own route."
11. THE Driver_Mobile_App SHALL implement formal assistance request UX flow with dispatcher approval trigger
12. THE Driver_Mobile_App SHALL display assistance details with parcel ID, destination, impact preview, and blockchain verification badge
13. THE Driver_Mobile_App SHALL provide Accept and Escalate/Call Dispatcher actions without direct rejection option
14. THE Driver_Mobile_App SHALL include mandatory UX copy stating navigation is optional and route choice remains with driver
15. THE Driver_Mobile_App SHALL implement architectural separation ensuring no navigation data flows to decision engine or trust evaluation logic

### Requirement 12: Driver Assistance Request Flow

**User Story:** As a driver, I want a clear, non-controlling assistance request process that respects my autonomy and provides transparent information about additional delivery requests.

#### Acceptance Criteria

1. WHEN a consolidation is approved by dispatcher, THE Driver_Mobile_App SHALL send assistance notification with parcel ID, destination address, estimated impact, and dispatcher contact
2. WHEN driver receives assistance notification, THE Driver_Mobile_App SHALL display assistance detail screen with parcel identifier, destination pin, carrier information, impact preview, and blockchain verification badge
3. WHEN viewing assistance details, THE Driver_Mobile_App SHALL provide Accept and Escalate/Call Dispatcher actions without exposing rejection or optimization controls
4. WHEN driver accepts assistance, THE Driver_Mobile_App SHALL present navigation assistance options with "View Map Preview" and "Open in Google Maps"
5. THE Driver_Mobile_App SHALL display mandatory UX copy: "Navigation is optional. You may choose your own route."
6. WHEN driver chooses in-app map preview, THE Driver_Mobile_App SHALL show current location, destination pin, suggested route, and traffic conditions without deviation alerts or performance evaluation
7. WHEN driver chooses external navigation, THE Driver_Mobile_App SHALL deep-link to Google Maps with pre-filled destination and handle full navigation externally
8. THE Driver_Mobile_App SHALL NOT receive navigation telemetry from external navigation
9. WHEN driver completes delivery, THE Driver_Mobile_App SHALL confirm via configurable methods (OTP/signature/photo) and record timestamp with coarse location
10. THE Driver_Mobile_App SHALL emit blockchain custody event for delivery confirmation
11. WHEN delivery is complete, THE Driver_Mobile_App SHALL offer optional post-delivery feedback with road condition, vehicle suitability, and obstruction options
12. THE Driver_Mobile_App SHALL ensure post-delivery feedback is low-friction, non-mandatory, and has no scoring impact
13. THE Driver_Mobile_App SHALL maintain architectural separation ensuring no navigation assistance data influences business logic or trust evaluation

**User Story:** As a driver, I want optional navigation assistance that respects my route choices and privacy, so that I can benefit from mapping technology without being monitored or controlled.

#### Acceptance Criteria

1. THE Driver_Mobile_App SHALL integrate Google Maps SDK for in-app map display with current location and destination markers only
2. THE Driver_Mobile_App SHALL provide "Open in Google Maps" functionality for full navigation in the native Google Maps app
3. THE Driver_Mobile_App SHALL use Directions API ONLY for displaying suggested routes without storing, comparing, or scoring actual routes taken
4. THE Driver_Mobile_App SHALL collect periodic coarse GPS pings with adjustable frequency for battery optimization
5. THE Driver_Mobile_App SHALL NOT implement route deviation detection, speed monitoring, or turn-by-turn compliance tracking
6. THE Driver_Mobile_App SHALL NOT store navigation telemetry or compare actual routes against suggested routes
7. THE Driver_Mobile_App SHALL clearly state data collection practices: "We collect only minimal location data required for delivery confirmation and operational safety. Navigation routes are never monitored or evaluated."
8. THE Driver_Mobile_App SHALL display this privacy statement in onboarding, settings, and driver consent flows
9. THE Driver_Mobile_App SHALL provide map preview functionality that is assistive only, showing traffic overview and suggested routes without enforcement
10. THE Driver_Mobile_App SHALL respect driver autonomy with clear messaging: "Navigation is optional. You may choose your own route."
11. THE Driver_Mobile_App SHALL implement formal assistance request UX flow with dispatcher approval trigger
12. THE Driver_Mobile_App SHALL display assistance details with parcel ID, destination, impact preview, and blockchain verification badge
13. THE Driver_Mobile_App SHALL provide Accept and Escalate/Call Dispatcher actions without direct rejection option
14. THE Driver_Mobile_App SHALL include mandatory UX copy stating navigation is optional and route choice remains with driver
15. THE Driver_Mobile_App SHALL implement architectural separation ensuring no navigation data flows to decision engine or trust evaluation logic
