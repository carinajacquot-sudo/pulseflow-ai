import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from '@gitroom/nestjs-libraries/database/prisma/prisma.service';
import { AutopilotService } from '@gitroom/backend/services/autopilot/autopilot.service';

@Injectable()
export class AutopilotCronService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AutopilotCronService.name);
  private intervalRef: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly autopilotService: AutopilotService
  ) {}

  onModuleInit() {
    if (process.env.DISABLE_AUTOPILOT_CRON === 'true') {
      return;
    }
    // Run every 6 hours by default
    const intervalMs = Number(
      process.env.AUTOPILOT_CRON_INTERVAL_MS || 6 * 60 * 60 * 1000
    );
    this.intervalRef = setInterval(() => {
      this.runFullAutopilotCycle().catch((err) =>
        this.logger.error(`Full Autopilot cycle failed: ${String(err)}`)
      );
    }, intervalMs);
    this.logger.log(
      `PulseFlow AI Full Autopilot worker started (interval: ${intervalMs}ms)`
    );
  }

  onModuleDestroy() {
    if (this.intervalRef) {
      clearInterval(this.intervalRef);
      this.intervalRef = null;
    }
  }

  async runFullAutopilotCycle(targetOrgId?: string) {
    const brands = await this.prisma.brandProfile.findMany({
      where: {
        autopilotMode: 'FULL_AUTOPILOT',
        ...(targetOrgId ? { organizationId: targetOrgId } : {}),
      },
    });

    const summary: Array<{
      organizationId: string;
      brandName: string;
      planCreated: boolean;
      scheduledCount: number;
    }> = [];

    for (const brand of brands) {
      let planCreated = false;
      let scheduledCount = 0;

      // 1. Ensure an active 30-day calendar plan exists
      let latestPlan = await this.prisma.contentCalendarPlan.findFirst({
        where: { organizationId: brand.organizationId },
        include: { items: { orderBy: { dayNumber: 'asc' } } },
        orderBy: { createdAt: 'desc' },
      });

      const unscheduledIdeas =
        latestPlan?.items.filter((i) => i.status === 'IDEA') || [];

      if (!latestPlan || unscheduledIdeas.length === 0) {
        latestPlan = await this.autopilotService.generate30DayCalendar(
          brand.organizationId
        );
        planCreated = true;
      }

      // 2. Schedule up to `postsPerWeek` next IDEA items into Postiz
      const toSchedule = latestPlan.items
        .filter((i) => i.status === 'IDEA')
        .slice(0, Math.max(1, brand.postsPerWeek));

      for (const item of toSchedule) {
        try {
          await this.autopilotService.markCalendarItemScheduled(
            brand.organizationId,
            item.id
          );
          scheduledCount++;
        } catch (err) {
          this.logger.warn(
            `Could not auto-schedule item ${item.id} for org ${brand.organizationId}: ${String(err)}`
          );
        }
      }

      // 3. Refresh optimization insights if none in last 7 days
      const recentInsight = await this.prisma.optimizationInsight.findFirst({
        where: {
          organizationId: brand.organizationId,
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        },
      });
      if (!recentInsight) {
        await this.autopilotService.runOptimizationAnalysis(
          brand.organizationId
        );
      }

      summary.push({
        organizationId: brand.organizationId,
        brandName: brand.brandName,
        planCreated,
        scheduledCount,
      });
    }

    return {
      executedAt: new Date().toISOString(),
      processedBrands: summary.length,
      summary,
    };
  }
}
