# Implementation Plan: Thuranth Platform

## Overview

This implementation plan breaks down the Thuranth platform development into discrete, manageable coding tasks. Each task builds incrementally on previous work, with property-based testing integrated throughout to ensure correctness. The plan follows a microservices architecture with TypeScript/Node.js backend and React/React Native frontends.

**Key Design Principles:**
- **Driver-Centric Approach**: The driver mobile application follows an assistive, non-controlling design that respects driver autonomy and builds trust through transparency
- **Privacy-First**: Minimal data collection with clear privacy statements and driver consent
- **Conservative Decision Making**: Only consolidate when all hard constraints are satisfied
- **Property-Based Testing**: Formal correctness validation through executable properties

## Tasks

- [x] 1. Project Setup and Core Infrastructure
  - Set up monorepo structure with Lerna/Nx for microservices
  - Configure TypeScript, ESLint, Prettier for all services
  - Set up Jest testing framework with fast-check for property-based testing
  - Create shared types and interfaces package
  - Set up Docker containers for PostgreSQL and Redis
  - Configure basic CI/CD pipeline
  - _Requirements: Foundation for all subsequent requirements_

- [x] 2. Core Data Models and Database Schema
  - [x] 2.1 Create TypeScript interfaces for all core entities
    - Define Parcel, Vehicle, Driver, Partner, Decision, TrustScore interfaces
    - Implement validation schemas using Joi or Zod
    - Create database migration scripts for PostgreSQL
    - _Requirements: 1.1, 6.1, 9.2_

  - [ ]\* 2.2 Write property test for data model validation
    - **Property 16: Capacity Tracking Consistency**
    - **Validates: Requirements 6.1, 6.2, 6.6, 6.7**

  - [x] 2.3 Implement database repositories with TypeORM
    - Create repository classes for all entities
    - Implement CRUD operations with proper error handling
    - Add database connection pooling and transaction support
    - _Requirements: 6.1, 9.3_

  - [ ]\* 2.4 Write unit tests for repository operations
    - Test CRUD operations and error conditions
    - Test transaction rollback scenarios
    - _Requirements: 6.1, 9.3_

- [-] 3. Decision Engine Core Implementation
  - [x] 3.1 Implement constraint evaluation algorithms
    - Create capacity checking logic for weight and volume
    - Implement SLA safety margin calculations
    - Build route deviation analysis using Google Maps API
    - Add trust score threshold validation
    - _Requirements: 1.2, 1.3, 1.4, 6.2, 6.3_

  - [ ]\* 3.2 Write property test for constraint validation
    - **Property 2: Comprehensive Constraint Validation**
    - **Validates: Requirements 1.2, 1.3, 1.4, 1.5**

  - [x] 3.3 Implement consolidation decision logic
    - Create decision engine service with NestJS
    - Implement vehicle evaluation and ranking algorithms
    - Add confidence score calculation
    - Build shadow mode functionality
    - _Requirements: 1.1, 1.6, 1.7_

  - [ ]\* 3.4 Write property test for complete vehicle evaluation
    - **Property 1: Complete Vehicle Evaluation**
    - **Validates: Requirements 1.1**

  - [ ]\* 3.5 Write property test for decision consistency
    - **Property 3: Decision Consistency**
    - **Validates: Requirements 1.6, 1.5**

  - [ ]\* 3.6 Write property test for shadow mode isolation
    - **Property 4: Shadow Mode Isolation**
    - **Validates: Requirements 1.7**

- [x] 4. Checkpoint - Core Decision Engine Validation
  - Ensure all decision engine tests pass, ask the user if questions arise.

- [x] 5. Vehicle Type Differentiation and Capacity Management
  - [x] 5.1 Implement vehicle type-specific constraint logic
    - Create separate constraint profiles for 2W and 4W vehicles
    - Implement stricter limits for two-wheelers
    - Add higher flexibility for four-wheelers
    - _Requirements: 6.4, 6.5_

  - [ ]\* 5.2 Write property test for vehicle type constraints
    - **Property 17: Vehicle Type Constraint Differentiation**
    - **Validates: Requirements 6.4, 6.5**

  - [x] 5.3 Implement real-time capacity tracking
    - Create capacity update service with Redis caching
    - Add immediate eligibility recalculation on capacity changes
    - Implement capacity audit logging
    - _Requirements: 6.6, 6.7_

- [x] 6. Trust Score Engine Implementation
  - [x] 6.1 Create trust score calculation algorithms
    - Implement weighted scoring with recency factors
    - Create performance metric tracking
    - Add score update triggers for delivery events
    - Build historical trend analysis
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.7_

  - [ ]\* 6.2 Write property test for trust score accuracy
    - **Property 14: Trust Score Calculation Accuracy**
    - **Validates: Requirements 5.1, 5.2, 5.3, 5.4**

  - [x] 6.3 Implement trust score transparency APIs
    - Create APIs for methodology access
    - Build partner score history endpoints
    - Add score change notification system
    - _Requirements: 5.5, 5.6, 5.7_

  - [ ]\* 6.4 Write property test for trust score transparency
    - **Property 15: Trust Score Transparency**
    - **Validates: Requirements 5.5, 5.7**

- [x] 7. SLA Management and Route Optimization
  - [x] 7.1 Implement SLA safety and route validation
    - Create SLA compliance checking algorithms
    - Build route deviation impact analysis
    - Implement safety buffer maintenance
    - Add SLA risk detection and monitoring
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

  - [ ]\* 7.2 Write property test for SLA preservation
    - **Property 18: SLA Preservation Priority**
    - **Validates: Requirements 7.1, 7.2, 7.3, 7.4**

  - [x] 7.3 Implement real-time SLA risk monitoring
    - Create risk detection service
    - Build dispatcher alert system
    - Add mitigation suggestion engine
    - Implement historical SLA performance tracking
    - _Requirements: 7.5, 7.6, 7.7_

  - [ ]\* 7.4 Write property test for risk monitoring
    - **Property 19: Real-time Risk Monitoring**
    - **Validates: Requirements 7.5, 7.6**

- [x] 8. Checkpoint - Core Business Logic Validation
  - Ensure all business logic tests pass, ask the user if questions arise.

- [x] 9. Real-time Communication Infrastructure
  - [x] 9.1 Implement WebSocket communication layer
    - Set up Socket.IO server with NestJS
    - Create real-time event broadcasting
    - Implement connection health monitoring
    - Add automatic reconnection logic
    - Build fallback to polling mode
    - _Requirements: 8.1, 8.2, 8.4, 8.5_

  - [ ]\* 9.2 Write property test for real-time communication
    - **Property 20: Real-time Communication Reliability**
    - **Validates: Requirements 8.1, 8.2, 8.3, 8.5**

  - [x] 9.3 Implement notification service
    - Create multi-channel notification system
    - Add push notification support
    - Implement SMS gateway integration
    - Build critical event notification logic
    - _Requirements: 8.3, 8.7_

  - [ ]\* 9.4 Write property test for critical notifications
    - **Property 21: Multi-channel Critical Notifications**
    - **Validates: Requirements 8.7**

- [x] 10. Dispatcher Web Application
  - [x] 10.1 Create React.js dashboard application
    - Set up React project with TypeScript
    - Implement authentication and routing
    - Create decision dashboard with real-time updates
    - Build interactive map visualization with Google Maps
    - _Requirements: 2.1, 2.2, 2.6_

  - [ ]\* 10.2 Write property test for decision information display
    - **Property 5: Decision Information Completeness**
    - **Validates: Requirements 2.2, 2.6**

  - [x] 10.3 Implement decision approval and override functionality
    - Create approval/rejection UI components
    - Build constraint override interface with permission checks
    - Add justification requirement for overrides
    - Implement decision execution and driver notification
    - _Requirements: 2.3, 2.4, 2.5_

  - [ ]\* 10.4 Write property test for approval execution
    - **Property 6: Approval Execution Chain**
    - **Validates: Requirements 2.3, 3.1**

  - [ ]\* 10.5 Write property test for override authorization
    - **Property 7: Override Authorization**
    - **Validates: Requirements 2.5**

  - [x] 10.6 Add filtering, sorting, and search capabilities
    - Implement decision list filtering by status, priority, time
    - Add sorting by confidence score, SLA risk, creation time
    - Create search functionality for parcels and vehicles
    - _Requirements: 2.7_

- [x] 11. Driver Mobile Application (Assistive Design)
  - [x] 11.1 Create React Native mobile application with assistive UX
    - Set up React Native project with TypeScript
    - Implement authentication and navigation
    - Create assistance request notification system (non-intrusive)
    - Build home screen with shift status and assigned stops (read-only)
    - Add dispatcher contact functionality
    - _Requirements: 3.1, 3.2, 11.10_

  - [x]\* 11.2 Write property test for driver assistance response handling
    - **Property 8: Driver Assistance Response Handling**
    - **Validates: Requirements 3.2, 3.3, 2.4**

  - [x] 11.3 Implement formal assistance request UX flow
    - Create assistance notification handler with dispatcher approval trigger
    - Build assistance detail screen with parcel ID, destination, impact preview
    - Add "Delivering on behalf of [Carrier]" display
    - Implement blockchain verification badge
    - Add Accept and Escalate/Call Dispatcher actions (no rejection option)
    - Include mandatory UX copy: "Navigation is optional. You may choose your own route."
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5_

  - [x] 11.4 Implement assistive navigation with Google Maps integration
    - Integrate Google Maps SDK for in-app map preview (assistive only)
    - Build "Open in Google Maps" deep link functionality with pre-filled destination
    - Create optional map preview with current location and destination markers
    - Implement Directions API for suggested routes (display only, no storage)
    - Add privacy-compliant location services with coarse GPS pings
    - Ensure no route data persistence, deviation comparison, or scoring
    - Add explicit exclusions: no deviation alerts, enforced routing, or performance evaluation
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 12.6, 12.7, 12.8_

  - [x] 11.5 Implement delivery confirmation with minimal data collection
    - Create parcel pickup recording interface with coarse location only
    - Build delivery confirmation system with optional photo/signature/OTP
    - Add timestamp recording for custody transfers
    - Implement offline data storage with integrity preservation
    - Emit blockchain custody events for delivery confirmation
    - _Requirements: 12.9, 12.10, 11.7_

  - [x]\* 11.6 Write property test for custody transfer recording
    - **Property 9: Custody Transfer Recording**
    - **Validates: Requirements 3.4, 3.5, 4.1**

  - [x] 11.7 Implement offline synchronization and data privacy
    - Create offline data queue system with local integrity
    - Build connectivity detection and sync mechanisms
    - Add conflict resolution for offline changes
    - Implement transparent data collection practices
    - Add privacy statement display in onboarding and settings
    - Ensure architectural separation: no navigation data flows to business logic
    - _Requirements: 3.7, 11.7, 11.8, 11.9, 11.15, 12.13_

  - [x]\* 11.8 Write property test for offline data integrity
    - **Property 10: Offline Data Integrity**
    - **Validates: Requirements 3.6, 3.7**

  - [x] 11.9 Implement optional post-delivery feedback system
    - Create one-tap feedback interface (completely optional)
    - Add road condition, vehicle suitability, and obstruction reporting
    - Ensure no penalties or requirements for feedback
    - Build feedback data collection without driver identification
    - Implement low-friction, non-mandatory feedback with no free-text input
    - _Requirements: 12.11, 12.12_

  - [x] 11.10 Implement privacy compliance and consent management
    - Add explicit privacy statements during onboarding
    - Include privacy documentation in settings
    - Implement consent flows for location services
    - Add compliance statement: "Navigation assistance is provided for convenience only. Route choice remains entirely with the driver and is never evaluated."
    - Ensure data collection transparency with clear statements about minimal data collection
    - _Requirements: 11.7, 11.8, 11.9, 11.10_

  - [x] 11.11 Configure Google Maps SDK with privacy constraints
    - Set up Maps SDK for Android/iOS with visual assistance only
    - Configure Location Services for periodic coarse GPS pings
    - Implement Directions API with read-only, non-persistent usage
    - Set up Google Maps app deep linking as primary navigation method
    - Explicitly disable Navigation SDK with enforcement, turn-by-turn telemetry, speed monitoring, route deviation detection, and ETA compliance scoring
    - Ensure no navigation data flows to decision engine or trust evaluation logic
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.15_

- [x] 12. Checkpoint - Frontend Applications Validation
  - Ensure all frontend tests pass, ask the user if questions arise.

- [x] 13. Blockchain Trust Layer Implementation
  - [x] 13.1 Set up Hyperledger Fabric network
    - Configure permissioned blockchain network
    - Set up certificate authorities and member organizations
    - Create channels for different data sensitivity levels
    - Deploy network with Docker containers
    - _Requirements: 4.4_

  - [ ]\* 13.2 Write property test for blockchain access control
    - **Property 12: Blockchain Access Control**
    - **Validates: Requirements 4.4**

  - [x] 13.3 Implement custody tracking smart contracts
    - Create chaincode for custody transfer recording
    - Build decision logging smart contracts
    - Add cryptographic proof generation
    - Implement audit trail query functions
    - _Requirements: 4.1, 4.2, 4.3, 4.7_

  - [ ]\* 13.4 Write property test for blockchain immutability
    - **Property 11: Blockchain Immutability**
    - **Validates: Requirements 4.2, 4.3, 4.7**

  - [x] 13.5 Implement blockchain integration service
    - Create Node.js service for blockchain interaction
    - Build local backup and retry mechanisms
    - Add external audit APIs
    - Implement error handling and resilience
    - _Requirements: 4.5, 4.6_

  - [ ]\* 13.6 Write property test for blockchain resilience
    - **Property 13: Blockchain Resilience**
    - **Validates: Requirements 4.5**

- [x] 14. Audit Logging and Compliance System
  - [x] 14.1 Implement comprehensive audit logging
    - Create audit service with structured logging
    - Build decision context and rationale logging
    - Add user action tracking with full metadata
    - Implement data modification snapshots
    - _Requirements: 9.1, 9.2, 9.3_

  - [ ]\* 14.2 Write property test for comprehensive audit logging
    - **Property 22: Comprehensive Audit Logging**
    - **Validates: Requirements 9.1, 9.2, 9.3**

  - [x] 14.3 Create audit query and reporting system
    - Build flexible log query APIs
    - Implement filtering by multiple dimensions
    - Add compliance violation detection
    - Create audit report generation
    - _Requirements: 9.4, 9.5, 9.6, 9.7_

  - [ ]\* 14.4 Write property test for audit query flexibility
    - **Property 23: Audit Query Flexibility**
    - **Validates: Requirements 9.6, 9.7**

- [x] 15. Configuration Management System
  - [x] 15.1 Implement dynamic configuration service
    - Create web-based configuration interface
    - Build parameter validation against business rules
    - Add immediate application of approved changes
    - Implement version history and rollback
    - _Requirements: 10.1, 10.2, 10.3, 10.4_

  - [x]\* 15.2 Write property test for configuration management
    - **Property 24: Configuration Management Integrity**
    - **Validates: Requirements 10.2, 10.3, 10.4**

  - [x] 15.3 Add configuration consistency validation
    - Build cross-component consistency checking
    - Implement approval workflows for critical changes
    - Create configuration templates
    - Add deployment validation
    - _Requirements: 10.5, 10.6, 10.7_

  - [x]\* 15.4 Write property test for configuration consistency
    - **Property 25: Configuration Consistency Validation**
    - **Validates: Requirements 10.5, 10.7**

  - [ ]\* 15.5 Write property test for driver assistance request flow integrity
    - **Property 26: Driver Assistance Request Flow Integrity**
    - **Validates: Requirements 12.1, 12.2, 12.3**

  - [ ]\* 15.6 Write property test for navigation assistance privacy compliance
    - **Property 27: Navigation Assistance Privacy Compliance**
    - **Validates: Requirements 11.3, 11.5, 11.6, 11.15, 12.8, 12.13**

  - [ ]\* 15.7 Write property test for optional navigation autonomy
    - **Property 28: Optional Navigation Autonomy**
    - **Validates: Requirements 11.10, 11.14, 12.5**

  - [ ]\* 15.8 Write property test for delivery confirmation data minimization
    - **Property 29: Delivery Confirmation Data Minimization**
    - **Validates: Requirements 12.9, 12.10, 11.7**

  - [ ]\* 15.9 Write property test for post-delivery feedback optionality
    - **Property 30: Post-Delivery Feedback Optionality**
    - **Validates: Requirements 12.11, 12.12**

- [x] 16. Integration and System Wiring
  - [x] 16.1 Wire all microservices together
    - Configure service discovery and communication
    - Set up API gateway with rate limiting
    - Implement inter-service authentication
    - Add health checks and monitoring
    - _Requirements: All integration requirements_

  - [x] 16.2 Implement end-to-end workflows
    - Create complete consolidation workflow
    - Build custody transfer end-to-end flow
    - Add trust score update workflows
    - Implement configuration change workflows
    - _Requirements: Cross-cutting workflow requirements_

  - [ ]\* 16.3 Write integration tests for complete workflows
    - Test end-to-end consolidation process
    - Test custody transfer with blockchain recording
    - Test real-time communication flows
    - _Requirements: All integrated requirements_

- [x] 17. Performance Optimization and Monitoring
  - [x] 17.1 Add performance monitoring and metrics
    - Implement Prometheus metrics collection
    - Add application performance monitoring
    - Create system health dashboards
    - Build alerting for performance thresholds
    - _Requirements: 8.6_

  - [x] 17.2 Optimize critical performance paths
    - Optimize decision engine response times
    - Add caching for frequently accessed data
    - Implement database query optimization
    - Add connection pooling and resource management
    - _Requirements: Performance aspects of all requirements_

- [x] 18. Final System Validation and Testing
  - [x] 18.1 Run comprehensive test suite
    - Execute all unit tests and property tests
    - Run integration tests across all services
    - Perform load testing on critical paths
    - Validate blockchain network performance
    - _Requirements: All requirements validation_

  - [x] 18.2 Perform end-to-end system testing
    - Test complete user workflows
    - Validate real-time communication under load
    - Test offline/online synchronization
    - Verify audit trail completeness
    - _Requirements: System-wide requirement validation_

- [x] 19. Final Checkpoint - Complete System Validation
  - Ensure all tests pass and system meets all requirements, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional property-based testing tasks that can be skipped for faster MVP delivery
- Each task references specific requirements for traceability
- Property tests validate universal correctness properties with minimum 100 iterations each
- Unit tests focus on specific examples, edge cases, and integration points
- Checkpoints ensure incremental validation and provide opportunities for user feedback
- The implementation follows microservices architecture with TypeScript/Node.js backend
- Frontend uses React.js for web and React Native for mobile applications
- Blockchain implementation uses Hyperledger Fabric for permissioned network
- All services include comprehensive error handling and monitoring
