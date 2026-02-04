import { Controller, Post, Get, Body, Param, UseGuards } from '@nestjs/common';
import { WorkflowService } from '../services/workflow.service';
import { AuthGuard } from '../guards/auth.guard';

@Controller('workflows')
@UseGuards(AuthGuard)
export class WorkflowController {
  constructor(private readonly workflowService: WorkflowService) {}

  @Post('consolidation/execute')
  async executeConsolidationWorkflow(@Body() input: any) {
    return this.workflowService.executeConsolidationWorkflow(input);
  }

  @Post('custody-transfer/execute')
  async executeCustodyTransferWorkflow(@Body() input: any) {
    return this.workflowService.executeCustodyTransferWorkflow(input);
  }

  @Post('trust-score-update/execute')
  async executeTrustScoreUpdateWorkflow(@Body() input: any) {
    return this.workflowService.executeTrustScoreUpdateWorkflow(input);
  }

  @Post('configuration-change/execute')
  async executeConfigurationChangeWorkflow(@Body() input: any) {
    return this.workflowService.executeConfigurationChangeWorkflow(input);
  }

  @Get('execution/:executionId')
  async getWorkflowExecution(@Param('executionId') executionId: string) {
    return this.workflowService.getWorkflowExecution(executionId);
  }

  @Get('execution/:executionId/status')
  async getWorkflowExecutionStatus(@Param('executionId') executionId: string) {
    const execution = await this.workflowService.getWorkflowExecution(executionId);
    return {
      executionId,
      status: execution?.status || 'NOT_FOUND',
      currentStep: execution?.currentStep,
      startTime: execution?.startTime,
      endTime: execution?.endTime,
      error: execution?.error,
    };
  }

  @Get('definitions')
  async getWorkflowDefinitions() {
    return this.workflowService.getWorkflowDefinitions();
  }

  @Get('executions')
  async getAllWorkflowExecutions() {
    return this.workflowService.getAllWorkflowExecutions();
  }
}