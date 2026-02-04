import { Injectable, Logger } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { ServiceDiscoveryService } from '@thuranth/service-discovery';
import axios from 'axios';
import {
  WorkflowDefinition,
  WorkflowExecution,
  WorkflowStep,
  WorkflowStepResult,
  WorkflowContext,
} from './types';

@Injectable()
export class WorkflowEngine {
  private readonly logger = new Logger(WorkflowEngine.name);
  private workflows = new Map<string, WorkflowDefinition>();
  private executions = new Map<string, WorkflowExecution>();

  constructor(private readonly serviceDiscovery: ServiceDiscoveryService) {}

  registerWorkflow(workflow: WorkflowDefinition): void {
    this.workflows.set(workflow.id, workflow);
    this.logger.log(`Registered workflow: ${workflow.name} (${workflow.id})`);
  }

  async executeWorkflow(workflowId: string, input: any): Promise<string> {
    const workflow = this.workflows.get(workflowId);
    if (!workflow) {
      throw new Error(`Workflow not found: ${workflowId}`);
    }

    const executionId = uuidv4();
    const execution: WorkflowExecution = {
      id: executionId,
      workflowId,
      status: 'PENDING',
      input,
      startTime: new Date(),
      stepResults: [],
    };

    this.executions.set(executionId, execution);
    this.logger.log(`Starting workflow execution: ${executionId} for workflow: ${workflowId}`);

    // Start execution asynchronously
    this.runWorkflow(execution, workflow).catch(error => {
      this.logger.error(`Workflow execution failed: ${executionId}`, error);
      execution.status = 'FAILED';
      execution.error = error.message;
      execution.endTime = new Date();
    });

    return executionId;
  }

  private async runWorkflow(execution: WorkflowExecution, workflow: WorkflowDefinition): Promise<void> {
    execution.status = 'RUNNING';
    
    const context: WorkflowContext = {
      executionId: execution.id,
      workflowId: workflow.id,
      input: execution.input,
      stepResults: new Map(),
      variables: new Map(),
    };

    try {
      let currentStepId = workflow.startStep;
      
      while (currentStepId) {
        const step = workflow.steps.find(s => s.id === currentStepId);
        if (!step) {
          throw new Error(`Step not found: ${currentStepId}`);
        }

        execution.currentStep = currentStepId;
        const stepResult = await this.executeStep(step, context);
        
        execution.stepResults.push(stepResult);
        context.stepResults.set(step.id, stepResult);

        if (stepResult.status === 'FAILED') {
          if (step.onFailure === 'ROLLBACK') {
            await this.rollbackWorkflow(execution, workflow, context);
            return;
          } else if (step.onFailure) {
            currentStepId = step.onFailure;
          } else {
            throw new Error(`Step failed: ${step.name}`);
          }
        } else {
          currentStepId = step.onSuccess || null;
        }
      }

      execution.status = 'COMPLETED';
      execution.output = this.buildWorkflowOutput(context);
      execution.endTime = new Date();
      
      this.logger.log(`Workflow execution completed: ${execution.id}`);
    } catch (error) {
      execution.status = 'FAILED';
      execution.error = error.message;
      execution.endTime = new Date();
      
      this.logger.error(`Workflow execution failed: ${execution.id}`, error);
      throw error;
    }
  }

  private async executeStep(step: WorkflowStep, context: WorkflowContext): Promise<WorkflowStepResult> {
    const stepResult: WorkflowStepResult = {
      stepId: step.id,
      status: 'RUNNING',
      startTime: new Date(),
      retryCount: 0,
    };

    this.logger.log(`Executing step: ${step.name} (${step.id})`);

    const maxRetries = step.retries || 0;
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        stepResult.retryCount = attempt;
        
        // Prepare step input
        const stepInput = this.prepareStepInput(step, context);
        stepResult.input = stepInput;

        // Execute the step
        const serviceUrl = await this.serviceDiscovery.getServiceUrl(step.service);
        if (!serviceUrl) {
          throw new Error(`Service not available: ${step.service}`);
        }

        const response = await axios({
          method: step.method,
          url: `${serviceUrl}${step.endpoint}`,
          data: stepInput,
          timeout: step.timeout || 30000,
          headers: {
            'Content-Type': 'application/json',
            'x-correlation-id': context.executionId,
            'x-workflow-step': step.id,
          },
        });

        stepResult.output = response.data;
        stepResult.status = 'COMPLETED';
        stepResult.endTime = new Date();

        // Store output in context variables
        if (step.output) {
          context.variables.set(step.id, response.data);
        }

        this.logger.log(`Step completed: ${step.name} (${step.id})`);
        return stepResult;

      } catch (error) {
        lastError = error;
        this.logger.warn(`Step attempt ${attempt + 1} failed: ${step.name}`, error.message);
        
        if (attempt < maxRetries) {
          // Wait before retry (exponential backoff)
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
        }
      }
    }

    stepResult.status = 'FAILED';
    stepResult.error = lastError?.message || 'Unknown error';
    stepResult.endTime = new Date();

    this.logger.error(`Step failed after ${maxRetries + 1} attempts: ${step.name}`);
    return stepResult;
  }

  private async rollbackWorkflow(
    execution: WorkflowExecution,
    workflow: WorkflowDefinition,
    context: WorkflowContext
  ): Promise<void> {
    this.logger.log(`Starting rollback for workflow execution: ${execution.id}`);
    execution.status = 'ROLLING_BACK';

    try {
      // Execute rollback steps in reverse order
      const completedSteps = execution.stepResults
        .filter(result => result.status === 'COMPLETED')
        .reverse();

      for (const stepResult of completedSteps) {
        const originalStep = workflow.steps.find(s => s.id === stepResult.stepId);
        if (originalStep?.rollbackAction) {
          await this.executeStep(originalStep.rollbackAction, context);
        }
      }

      // Execute workflow-level rollback steps
      if (workflow.rollbackSteps) {
        for (const rollbackStep of workflow.rollbackSteps) {
          await this.executeStep(rollbackStep, context);
        }
      }

      execution.status = 'ROLLED_BACK';
      execution.endTime = new Date();
      
      this.logger.log(`Workflow rollback completed: ${execution.id}`);
    } catch (error) {
      execution.status = 'FAILED';
      execution.error = `Rollback failed: ${error.message}`;
      execution.endTime = new Date();
      
      this.logger.error(`Workflow rollback failed: ${execution.id}`, error);
    }
  }

  private prepareStepInput(step: WorkflowStep, context: WorkflowContext): any {
    if (!step.input) {
      return context.input;
    }

    // Simple template replacement for now
    let stepInput = JSON.stringify(step.input);
    
    // Replace context variables
    stepInput = stepInput.replace(/\$\{input\.(\w+)\}/g, (match, key) => {
      return context.input[key] || match;
    });

    stepInput = stepInput.replace(/\$\{steps\.(\w+)\.output\.(\w+)\}/g, (match, stepId, key) => {
      const stepResult = context.stepResults.get(stepId);
      return stepResult?.output?.[key] || match;
    });

    stepInput = stepInput.replace(/\$\{variables\.(\w+)\}/g, (match, key) => {
      return context.variables.get(key) || match;
    });

    return JSON.parse(stepInput);
  }

  private buildWorkflowOutput(context: WorkflowContext): any {
    const output: any = {
      executionId: context.executionId,
      workflowId: context.workflowId,
      input: context.input,
    };

    // Include outputs from all completed steps
    context.stepResults.forEach((result, stepId) => {
      if (result.status === 'COMPLETED' && result.output) {
        output[stepId] = result.output;
      }
    });

    return output;
  }

  getExecution(executionId: string): WorkflowExecution | undefined {
    return this.executions.get(executionId);
  }

  getWorkflow(workflowId: string): WorkflowDefinition | undefined {
    return this.workflows.get(workflowId);
  }

  getAllWorkflows(): WorkflowDefinition[] {
    return Array.from(this.workflows.values());
  }

  getAllExecutions(): WorkflowExecution[] {
    return Array.from(this.executions.values());
  }
}