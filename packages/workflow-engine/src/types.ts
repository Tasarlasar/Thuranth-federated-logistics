export interface WorkflowStep {
  id: string;
  name: string;
  service: string;
  endpoint: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  input?: any;
  output?: any;
  timeout?: number;
  retries?: number;
  onSuccess?: string; // Next step ID
  onFailure?: string; // Next step ID or 'ROLLBACK'
  rollbackAction?: WorkflowStep;
}

export interface WorkflowDefinition {
  id: string;
  name: string;
  description: string;
  version: string;
  steps: WorkflowStep[];
  startStep: string;
  rollbackSteps?: WorkflowStep[];
}

export interface WorkflowExecution {
  id: string;
  workflowId: string;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'ROLLING_BACK' | 'ROLLED_BACK';
  currentStep?: string;
  input: any;
  output?: any;
  error?: string;
  startTime: Date;
  endTime?: Date;
  stepResults: WorkflowStepResult[];
}

export interface WorkflowStepResult {
  stepId: string;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'SKIPPED';
  input?: any;
  output?: any;
  error?: string;
  startTime: Date;
  endTime?: Date;
  retryCount: number;
}

export interface WorkflowContext {
  executionId: string;
  workflowId: string;
  input: any;
  stepResults: Map<string, WorkflowStepResult>;
  variables: Map<string, any>;
}