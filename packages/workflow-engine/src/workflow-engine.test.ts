import { WorkflowEngine } from './workflow-engine';
import { WorkflowDefinition } from './types';

// Mock ServiceDiscoveryService
const mockServiceDiscovery = {
  getServiceUrl: jest.fn(),
};

// Mock axios
jest.mock('axios');
const mockedAxios = require('axios');

describe('WorkflowEngine', () => {
  let workflowEngine: WorkflowEngine;

  beforeEach(() => {
    workflowEngine = new WorkflowEngine(mockServiceDiscovery as any);
    jest.clearAllMocks();
  });

  const simpleWorkflow: WorkflowDefinition = {
    id: 'test-workflow',
    name: 'Test Workflow',
    description: 'A simple test workflow',
    version: '1.0.0',
    startStep: 'step1',
    steps: [
      {
        id: 'step1',
        name: 'First Step',
        service: 'test-service',
        endpoint: '/api/test',
        method: 'POST',
        input: { message: 'hello' },
        onSuccess: 'step2',
        onFailure: null,
      },
      {
        id: 'step2',
        name: 'Second Step',
        service: 'test-service',
        endpoint: '/api/test2',
        method: 'GET',
        onSuccess: null,
        onFailure: null,
      },
    ],
  };

  it('should register a workflow', () => {
    workflowEngine.registerWorkflow(simpleWorkflow);
    const workflow = workflowEngine.getWorkflow('test-workflow');
    expect(workflow).toEqual(simpleWorkflow);
  });

  it('should execute a simple workflow', async () => {
    workflowEngine.registerWorkflow(simpleWorkflow);

    // Mock service discovery
    mockServiceDiscovery.getServiceUrl.mockResolvedValue('http://localhost:3000');

    // Mock axios responses
    mockedAxios.mockResolvedValueOnce({ data: { result: 'step1-success' } });
    mockedAxios.mockResolvedValueOnce({ data: { result: 'step2-success' } });

    const executionId = await workflowEngine.executeWorkflow('test-workflow', { input: 'test' });
    expect(executionId).toBeDefined();

    // Wait a bit for async execution
    await new Promise(resolve => setTimeout(resolve, 100));

    const execution = workflowEngine.getExecution(executionId);
    expect(execution).toBeDefined();
    expect(execution?.status).toBe('COMPLETED');
    expect(execution?.stepResults).toHaveLength(2);
  });

  it('should handle workflow step failure', async () => {
    const failingWorkflow: WorkflowDefinition = {
      id: 'failing-workflow',
      name: 'Failing Workflow',
      description: 'A workflow that fails',
      version: '1.0.0',
      startStep: 'failing-step',
      steps: [
        {
          id: 'failing-step',
          name: 'Failing Step',
          service: 'test-service',
          endpoint: '/api/fail',
          method: 'POST',
          onSuccess: null,
          onFailure: null,
        },
      ],
    };

    workflowEngine.registerWorkflow(failingWorkflow);

    // Mock service discovery
    mockServiceDiscovery.getServiceUrl.mockResolvedValue('http://localhost:3000');

    // Mock axios to throw error
    mockedAxios.mockRejectedValueOnce(new Error('Service unavailable'));

    const executionId = await workflowEngine.executeWorkflow('failing-workflow', { input: 'test' });
    expect(executionId).toBeDefined();

    // Wait a bit for async execution
    await new Promise(resolve => setTimeout(resolve, 100));

    const execution = workflowEngine.getExecution(executionId);
    expect(execution).toBeDefined();
    expect(execution?.status).toBe('FAILED');
    expect(execution?.error).toBeDefined();
  });

  it('should handle service not available', async () => {
    workflowEngine.registerWorkflow(simpleWorkflow);

    // Mock service discovery to return null (service not available)
    mockServiceDiscovery.getServiceUrl.mockResolvedValue(null);

    const executionId = await workflowEngine.executeWorkflow('test-workflow', { input: 'test' });
    expect(executionId).toBeDefined();

    // Wait a bit for async execution
    await new Promise(resolve => setTimeout(resolve, 100));

    const execution = workflowEngine.getExecution(executionId);
    expect(execution).toBeDefined();
    expect(execution?.status).toBe('FAILED');
    expect(execution?.error).toContain('Service not available');
  });

  it('should return all registered workflows', () => {
    workflowEngine.registerWorkflow(simpleWorkflow);
    
    const workflows = workflowEngine.getAllWorkflows();
    expect(workflows).toHaveLength(1);
    expect(workflows[0]).toEqual(simpleWorkflow);
  });

  it('should return all executions', async () => {
    workflowEngine.registerWorkflow(simpleWorkflow);
    mockServiceDiscovery.getServiceUrl.mockResolvedValue('http://localhost:3000');
    mockedAxios.mockResolvedValue({ data: { result: 'success' } });

    const executionId1 = await workflowEngine.executeWorkflow('test-workflow', { input: 'test1' });
    const executionId2 = await workflowEngine.executeWorkflow('test-workflow', { input: 'test2' });

    const executions = workflowEngine.getAllExecutions();
    expect(executions).toHaveLength(2);
    expect(executions.map(e => e.id)).toContain(executionId1);
    expect(executions.map(e => e.id)).toContain(executionId2);
  });
});