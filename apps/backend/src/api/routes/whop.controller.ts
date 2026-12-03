import {
  Body,
  Controller,
  Headers,
  Post,
  RawBodyRequest,
  Req,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Organization } from '@prisma/client';
import { Request } from 'express';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';
import {
  WhopPlanTier,
  WhopService,
} from '@gitroom/backend/services/autopilot/whop.service';

@ApiTags('Whop Billing')
@Controller('/whop')
export class WhopBillingController {
  constructor(private readonly whopService: WhopService) {}

  @Post('/checkout')
  async createCheckout(
    @GetOrgFromRequest() org: Organization,
    @Body() body: { plan: WhopPlanTier }
  ) {
    return this.whopService.createCheckoutSession(
      org.id,
      body?.plan || 'pro'
    );
  }
}

@ApiTags('Whop Webhook')
@Controller('/whop')
export class WhopWebhookController {
  constructor(private readonly whopService: WhopService) {}

  @Post('/webhook')
  async handleWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers() headers: Record<string, string | string[] | undefined>,
    @Body() body: any
  ) {
    const rawBody = req.rawBody
      ? req.rawBody.toString('utf8')
      : JSON.stringify(body);
    this.whopService.verifyWebhookSignature(rawBody, headers);
    return this.whopService.handleWebhookEvent(body);
  }
}
