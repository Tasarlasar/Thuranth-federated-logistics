import { Injectable, Logger } from '@nestjs/common';

export interface RetryOptions {
  maxAttempts: number;
  delayMs: number;
  backoffMultiplier?: number;
  maxDelayMs?: number;
  retryCondition?: (error: any) => boolean;
}

export interface RetryResult<T> {
  result: T;
  attempts: number;
  totalTime: number;
  errors: Error[];
}

@Injectable()
export class RetryService {
  private readonly logger = new Logger(RetryService.name);

  /**
   * Execute an operation with retry logic
   */
  async executeWithRetry<T>(
    operation: () => Promise<T>,
    options: RetryOptions,
  ): Promise<T> {
    const {
      maxAttempts,
      delayMs,
      backoffMultiplier = 1,
      maxDelayMs = 30000,
      retryCondition = () => true,
    } = options;

    const errors: Error[] = [];
    const startTime = Date.now();
    let currentDelay = delayMs;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        this.logger.debug(`Executing operation, attempt ${attempt}/${maxAttempts}`);
        const result = await operation();
        
        if (attempt > 1) {
          const totalTime = Date.now() - startTime;
          this.logger.log(`Operation succeeded on attempt ${attempt}/${maxAttempts} after ${totalTime}ms`);
        }
        
        return result;
      } catch (error) {
        errors.push(error);
        this.logger.warn(`Operation failed on attempt ${attempt}/${maxAttempts}: ${error.message}`);

        // Check if we should retry this error
        if (!retryCondition(error)) {
          this.logger.error('Error condition indicates no retry should be attempted');
          throw error;
        }

        // If this was the last attempt, throw the error
        if (attempt === maxAttempts) {
          const totalTime = Date.now() - startTime;
          this.logger.error(`Operation failed after ${maxAttempts} attempts in ${totalTime}ms`);
          throw new Error(`Operation failed after ${maxAttempts} attempts. Last error: ${error.message}`);
        }

        // Wait before next attempt
        if (attempt < maxAttempts) {
          this.logger.debug(`Waiting ${currentDelay}ms before next attempt`);
          await this.delay(currentDelay);
          
          // Apply backoff multiplier
          currentDelay = Math.min(currentDelay * backoffMultiplier, maxDelayMs);
        }
      }
    }

    // This should never be reached, but TypeScript requires it
    throw new Error('Unexpected end of retry loop');
  }

  /**
   * Execute an operation with exponential backoff
   */
  async executeWithExponentialBackoff<T>(
    operation: () => Promise<T>,
    maxAttempts: number = 3,
    initialDelayMs: number = 1000,
    maxDelayMs: number = 30000,
  ): Promise<T> {
    return this.executeWithRetry(operation, {
      maxAttempts,
      delayMs: initialDelayMs,
      backoffMultiplier: 2,
      maxDelayMs,
      retryCondition: (error) => this.isRetryableError(error),
    });
  }

  /**
   * Execute multiple operations with retry, stopping on first success
   */
  async executeWithFallback<T>(
    operations: (() => Promise<T>)[],
    retryOptions: RetryOptions,
  ): Promise<T> {
    const errors: Error[] = [];

    for (let i = 0; i < operations.length; i++) {
      try {
        this.logger.debug(`Trying operation ${i + 1}/${operations.length}`);
        return await this.executeWithRetry(operations[i], retryOptions);
      } catch (error) {
        errors.push(error);
        this.logger.warn(`Operation ${i + 1} failed: ${error.message}`);
      }
    }

    throw new Error(`All ${operations.length} operations failed. Errors: ${errors.map(e => e.message).join(', ')}`);
  }

  /**
   * Execute an operation with circuit breaker pattern
   */
  async executeWithCircuitBreaker<T>(
    operation: () => Promise<T>,
    circuitBreakerKey: string,
    options: {
      failureThreshold: number;
      resetTimeoutMs: number;
      retryOptions: RetryOptions;
    },
  ): Promise<T> {
    const circuitState = this.getCircuitState(circuitBreakerKey);

    // Check if circuit is open
    if (circuitState.isOpen) {
      const timeSinceLastFailure = Date.now() - circuitState.lastFailureTime;
      if (timeSinceLastFailure < options.resetTimeoutMs) {
        throw new Error(`Circuit breaker is open for ${circuitBreakerKey}. Try again in ${options.resetTimeoutMs - timeSinceLastFailure}ms`);
      } else {
        // Reset circuit to half-open
        circuitState.isOpen = false;
        circuitState.isHalfOpen = true;
        this.logger.log(`Circuit breaker for ${circuitBreakerKey} is now half-open`);
      }
    }

    try {
      const result = await this.executeWithRetry(operation, options.retryOptions);
      
      // Success - reset circuit breaker
      if (circuitState.isHalfOpen) {
        circuitState.isHalfOpen = false;
        circuitState.failureCount = 0;
        this.logger.log(`Circuit breaker for ${circuitBreakerKey} is now closed`);
      }
      
      return result;
    } catch (error) {
      // Failure - update circuit breaker state
      circuitState.failureCount++;
      circuitState.lastFailureTime = Date.now();
      
      if (circuitState.failureCount >= options.failureThreshold) {
        circuitState.isOpen = true;
        circuitState.isHalfOpen = false;
        this.logger.error(`Circuit breaker for ${circuitBreakerKey} is now open after ${circuitState.failureCount} failures`);
      }
      
      throw error;
    }
  }

  /**
   * Batch retry operations with controlled concurrency
   */
  async executeBatchWithRetry<T>(
    operations: (() => Promise<T>)[],
    retryOptions: RetryOptions,
    concurrency: number = 5,
  ): Promise<Array<{ success: boolean; result?: T; error?: Error }>> {
    const results: Array<{ success: boolean; result?: T; error?: Error }> = [];
    const executing: Promise<void>[] = [];

    for (let i = 0; i < operations.length; i++) {
      const operation = operations[i];
      
      const executeOperation = async (index: number) => {
        try {
          const result = await this.executeWithRetry(operation, retryOptions);
          results[index] = { success: true, result };
        } catch (error) {
          results[index] = { success: false, error };
        }
      };

      executing.push(executeOperation(i));

      // Control concurrency
      if (executing.length >= concurrency) {
        await Promise.race(executing);
        // Remove completed promises
        for (let j = executing.length - 1; j >= 0; j--) {
          if (results[j] !== undefined) {
            executing.splice(j, 1);
          }
        }
      }
    }

    // Wait for remaining operations
    await Promise.all(executing);

    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;
    this.logger.log(`Batch execution completed: ${successful} successful, ${failed} failed`);

    return results;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private isRetryableError(error: any): boolean {
    // Define which errors should trigger a retry
    const retryableErrors = [
      'ECONNREFUSED',
      'ENOTFOUND',
      'ETIMEDOUT',
      'ECONNRESET',
      'NETWORK_ERROR',
      'TIMEOUT',
      'SERVICE_UNAVAILABLE',
    ];

    const errorMessage = error.message || '';
    const errorCode = error.code || '';

    return retryableErrors.some(retryableError => 
      errorMessage.includes(retryableError) || errorCode === retryableError
    );
  }

  // Simple in-memory circuit breaker state (in production, use Redis or similar)
  private circuitStates = new Map<string, {
    isOpen: boolean;
    isHalfOpen: boolean;
    failureCount: number;
    lastFailureTime: number;
  }>();

  private getCircuitState(key: string) {
    if (!this.circuitStates.has(key)) {
      this.circuitStates.set(key, {
        isOpen: false,
        isHalfOpen: false,
        failureCount: 0,
        lastFailureTime: 0,
      });
    }
    return this.circuitStates.get(key)!;
  }

  /**
   * Get circuit breaker status
   */
  getCircuitBreakerStatus(key: string): {
    isOpen: boolean;
    isHalfOpen: boolean;
    failureCount: number;
    lastFailureTime: number;
  } {
    return { ...this.getCircuitState(key) };
  }

  /**
   * Reset circuit breaker
   */
  resetCircuitBreaker(key: string): void {
    const state = this.getCircuitState(key);
    state.isOpen = false;
    state.isHalfOpen = false;
    state.failureCount = 0;
    state.lastFailureTime = 0;
    this.logger.log(`Circuit breaker for ${key} has been reset`);
  }
}