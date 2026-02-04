import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { 
  WorkflowEngine, 
  consolidationWorkflow, 
  custodyTransferWorkflow, 
  trustScoreUpdateWorkflow, 
  configurationChangeWorkflow,
  WorkflowExecution,
  WorkflowDefinition
} from '@thuranth/workflow-engine';
import { ServiceDiscoveryService } from './service-discovery.service';

@Injectable()
export class WorkflowService implements OnModuleInit {
  private readonly logger = new Logger(WorkflowService.name);
  private workflowEngine: WorkflowEngine;

  constructor(private readonly serviceDiscovery: ServiceDiscoveryService) {
    this.workflowEngine = new WorkflowEngine(serviceDiscovery);
  }

  async onModuleInit() {
    // Register all workflow definitions
    this.workflowEngine.registerWorkflow(consolidationWorkflow);
    this.workflowEngine.registerWorkflow(custodyTransferWorkflow);
    this.workflowEngine.registerWorkflow(trustScoreUpdateWorkflow);
    this.workflowEngine.registerWorkflow(configurationChangeWorkflow);

    this.logger.log('Workflow service initialized with all workflow definitions');
  }

  async executeConsolidationWorkflow(input: any): Promise<{ executionId: string }> {
    const executionId = await this.workflowEngine.executeWorkflow('consolidation-workflow', input);
    this.logger.log(`Started consolidation workflow execution: ${executionId}`);
    return { executionId };
  }

  async executeCustodyTransferWorkflow(input: any): Promise<{ executionId: string }> {
    const executionId = await this.workflowEngine.executeWorkflow('custody-transfer-workflow', input);
    this.logger.log(`Started custody transfer workflow execution: ${executionId}`);
    return { executionId };
  }

  async executeTrustScoreUpdateWorkflow(input: any): Promise<{ executionId: string }> {
    const executionId = await this.workflowEngine.executeWorkflow('trust-score-update-workflow', input);
    this.logger.log(`Started trust score update workflow execution: ${executionId}`);
    return { executionId };
  }

  async executeConfigurationChangeWorkflow(input: any): Promise<{ executionId: string }> {
    const executionId = await this.workflowEngine.executeWorkflow('configuration-change-workflow', input);
    this.logger.log(`Started configuration change workflow execution: ${executionId}`);
    return { executionId };
  }

  async getWorkflowExecution(executionId: string): Promise<WorkflowExecution | null> {
    return this.workflowEngine.getExecution(executionId) || null;
  }

  async getWorkflowDefinitions(): Promise<WorkflowDefinition[]> {
    return this.workflowEngine.getAllWorkflows();
  }

  async getAllWorkflowExecutions(): Promise<WorkflowExecution[]> {
    return this.workflowEngine.getAllExecutions();
  }
}