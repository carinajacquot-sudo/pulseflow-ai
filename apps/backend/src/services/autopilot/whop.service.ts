import {
  BadRequestException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '@gitroom/nestjs-libraries/database/prisma/prisma.service';
import * as crypto from 'crypto';

export type WhopPlanTier = 'starter' | 'pro' | 'business';

@Injectable()
export class WhopService {
  private readonly logger = new Logger(WhopService.name);

  constructor(private readonly prisma: PrismaService) {}

  private getApiBaseUrl(): string {
    return process.env.WHOP_SANDBOX === 'true'
      ? 'https://sandbox-api.whop.com/api/v1'
      : 'https://api.whop.com/api/v1';
  }

  private resolvePlanId(plan: WhopPlanTier): string {
    const map: Record<WhopPlanTier, string | undefined> = {
      starter: process.env.WHOP_PLAN_STARTER_ID,
      pro: process.env.WHOP_PLAN_PRO_ID,
      business: process.env.WHOP_PLAN_BUSINESS_ID,
    };
    const planId = map[plan];
    if (!planId) {
      throw new BadRequestException(
        `Variable d'environnement WHOP_PLAN_${plan.toUpperCase()}_ID manquante.`
      );
    }
    return planId;
  }

  private mapPlanToSubscriptionTier(
    plan?: string
  ): 'STANDARD' | 'PRO' | 'ULTIMATE' {
    const normalized = (plan || '').toLowerCase();
    if (normalized === 'business' || normalized === 'ultimate') return 'ULTIMATE';
    if (normalized === 'starter' || normalized === 'standard') return 'STANDARD';
    return 'PRO';
  }

  async createCheckoutSession(organizationId: string, plan: WhopPlanTier) {
    const apiKey = process.env.WHOP_API_KEY;
    if (!apiKey) {
      throw new BadRequestException(
        'WHOP_API_KEY non configurée sur le serveur.'
      );
    }

    const planId = this.resolvePlanId(plan);
    const frontendUrl =
      process.env.FRONTEND_URL || 'http://localhost:4200';

    const response = await fetch(
      `${this.getApiBaseUrl()}/checkout_configurations`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          plan_id: planId,
          metadata: {
            organizationId,
            plan,
            brand: 'pulseflow-ai',
          },
          redirect_url: `${frontendUrl}/autopilot?billing=success&plan=${plan}`,
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      this.logger.error(`Whop checkout creation failed: ${errText}`);
      throw new BadRequestException(
        `Impossible de créer le checkout Whop (${response.status}).`
      );
    }

    const data = (await response.json()) as {
      id?: string;
      purchase_url?: string;
    };

    return {
      checkoutId: data.id,
      purchaseUrl: data.purchase_url,
      plan,
    };
  }

  verifyWebhookSignature(
    rawBody: string,
    headers: Record<string, string | string[] | undefined>
  ): boolean {
    const secret = process.env.WHOP_WEBHOOK_SECRET;
    if (!secret) {
      throw new UnauthorizedException('WHOP_WEBHOOK_SECRET non configuré.');
    }

    const webhookId = String(headers['webhook-id'] || '');
    const webhookTimestamp = String(headers['webhook-timestamp'] || '');
    const webhookSignature = String(headers['webhook-signature'] || '');

    if (!webhookId || !webhookTimestamp || !webhookSignature) {
      throw new UnauthorizedException('En-têtes de signature Whop manquants.');
    }

    // 5-minute replay attack window
    const nowSec = Math.floor(Date.now() / 1000);
    const tsSec = Number(webhookTimestamp);
    if (!Number.isFinite(tsSec) || Math.abs(nowSec - tsSec) > 300) {
      throw new UnauthorizedException('Timestamp webhook Whop expiré.');
    }

    const signedPayload = `${webhookId}.${webhookTimestamp}.${rawBody}`;
    const expectedSig = crypto
      .createHmac('sha256', secret)
      .update(signedPayload)
      .digest('base64');

    const signatures = webhookSignature
      .split(' ')
      .map((part) => part.replace(/^v1,/, '').trim())
      .filter(Boolean);

    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    const valid = signatures.some((sig) => {
      const sigBuf = Buffer.from(sig, 'utf8');
      return (
        sigBuf.length === expectedBuf.length &&
        crypto.timingSafeEqual(sigBuf, expectedBuf)
      );
    });

    if (!valid) {
      throw new UnauthorizedException('Signature webhook Whop invalide.');
    }

    return true;
  }

  async handleWebhookEvent(event: {
    type?: string;
    data?: {
      id?: string;
      status?: string;
      user_id?: string;
      metadata?: Record<string, string>;
    };
  }) {
    const eventType = event?.type || '';
    const data = event?.data || {};
    const organizationId = data?.metadata?.organizationId;
    const plan = data?.metadata?.plan;

    this.logger.log(`Whop webhook received: ${eventType}`);

    if (!organizationId) {
      return { received: true, ignored: 'missing_organization_id' };
    }

    if (
      eventType === 'membership.activated' ||
      eventType === 'payment.succeeded'
    ) {
      const tier = this.mapPlanToSubscriptionTier(plan);
      const existing = await this.prisma.subscription.findFirst({
        where: { organizationId },
      });

      if (existing) {
        await this.prisma.subscription.update({
          where: { id: existing.id },
          data: {
            subscriptionTier: tier,
            identifier: data.id || existing.identifier,
            cancelAt: null,
          },
        });
      } else {
        await this.prisma.subscription.create({
          data: {
            organizationId,
            subscriptionTier: tier,
            totalChannels: tier === 'ULTIMATE' ? 50 : tier === 'PRO' ? 15 : 5,
            period: 'MONTHLY',
            identifier: data.id || `whop-${Date.now()}`,
            isLifetime: false,
          },
        });
      }

      return { received: true, organizationId, tier, status: 'activated' };
    }

    if (
      eventType === 'membership.updated' &&
      (data.status === 'canceled' || data.status === 'expired')
    ) {
      await this.prisma.subscription.updateMany({
        where: { organizationId },
        data: { cancelAt: new Date() },
      });
      return { received: true, organizationId, status: 'canceled' };
    }

    return { received: true, eventType };
  }
}
