import {
  Controller,
  All,
  Req,
  Res,
  UseGuards,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { AuthGuard } from '../guards/auth.guard';
import { RateLimitGuard } from '../guards/rate-limit.guard';
import { ProxyService } from '../services/proxy.service';

@Controller()
@UseGuards(RateLimitGuard, AuthGuard)
export class ProxyController {
  private readonly logger = new Logger(ProxyController.name);

  constructor(private proxyService: ProxyService) {}

  /**
   * Proxy requests to Decision Engine Service
   */
  @All('decisions/*')
  async proxyToDecisionEngine(@Req() req: Request, @Res() res: Response) {
    this.logger.debug(`Proxying request to Decision Engine: ${req.method} ${req.url}`);
    return this.proxyService.proxyRequest(req, res, 'decision-engine');
  }

  /**
   * Proxy requests to Trust Score Engine Service
   */
  @All('trust-scores/*')
  async proxyToTrustScoreEngine(@Req() req: Request, @Res() res: Response) {
    this.logger.debug(`Proxying request to Trust Score Engine: ${req.method} ${req.url}`);
    return this.proxyService.proxyRequest(req, res, 'trust-score-engine');
  }

  /**
   * Proxy requests to Notification Service
   */
  @All('notifications/*')
  async proxyToNotificationService(@Req() req: Request, @Res() res: Response) {
    this.logger.debug(`Proxying request to Notification Service: ${req.method} ${req.url}`);
    return this.proxyService.proxyRequest(req, res, 'notification-service');
  }

  /**
   * Proxy requests to Blockchain Service
   */
  @All('blockchain/*')
  async proxyToBlockchainService(@Req() req: Request, @Res() res: Response) {
    this.logger.debug(`Proxying request to Blockchain Service: ${req.method} ${req.url}`);
    return this.proxyService.proxyRequest(req, res, 'blockchain-service');
  }

  /**
   * Proxy requests to Configuration Service
   */
  @All('configuration/*')
  async proxyToConfigurationService(@Req() req: Request, @Res() res: Response) {
    this.logger.debug(`Proxying request to Configuration Service: ${req.method} ${req.url}`);
    return this.proxyService.proxyRequest(req, res, 'configuration-service');
  }
}