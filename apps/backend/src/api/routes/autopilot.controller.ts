import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Organization } from '@prisma/client';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';
import {
  AbTestRequestDto,
  AutopilotService,
  CreateVideoProjectDto,
  UpsertBrandDto,
  UpsertProviderKeyDto,
} from '@gitroom/backend/services/autopilot/autopilot.service';
import { AutopilotCronService } from '@gitroom/backend/services/autopilot/autopilot.cron.service';

@ApiTags('AI Marketing Autopilot')
@Controller('/autopilot')
export class AutopilotController {
  constructor(
    private readonly autopilotService: AutopilotService,
    private readonly autopilotCronService: AutopilotCronService
  ) {}

  // 1. Brand Profile & Autopilot Mode
  @Get('/brand')
  async getBrand(@GetOrgFromRequest() org: Organization) {
    return this.autopilotService.getBrandProfile(org.id);
  }

  @Post('/brand')
  async upsertBrand(
    @GetOrgFromRequest() org: Organization,
    @Body() body: UpsertBrandDto
  ) {
    return this.autopilotService.upsertBrandProfile(org.id, body);
  }

  // 2. Autonomous Marketing Strategy Agent
  @Get('/strategies')
  async getStrategies(@GetOrgFromRequest() org: Organization) {
    return this.autopilotService.getStrategies(org.id);
  }

  @Post('/strategy/generate')
  async generateStrategy(@GetOrgFromRequest() org: Organization) {
    return this.autopilotService.generateStrategy(org.id);
  }

  // 3. 30-Day Smart Content Planner
  @Get('/planner')
  async getPlanner(@GetOrgFromRequest() org: Organization) {
    return this.autopilotService.getCalendarPlans(org.id);
  }

  @Post('/planner/generate-30-days')
  async generate30DayPlan(@GetOrgFromRequest() org: Organization) {
    return this.autopilotService.generate30DayCalendar(org.id);
  }

  @Post('/planner/items/:id/schedule')
  async schedulePlannerItem(
    @GetOrgFromRequest() org: Organization,
    @Param('id') id: string,
    @Body() body: { postizPostId?: string }
  ) {
    return this.autopilotService.markCalendarItemScheduled(
      org.id,
      id,
      body?.postizPostId
    );
  }

  // 4. AI Video Factory & Multi-Format Auto-Adaptation
  @Get('/video-factory')
  async getVideoProjects(@GetOrgFromRequest() org: Organization) {
    return this.autopilotService.getVideoProjects(org.id);
  }

  @Post('/video-factory/create')
  async createVideoProject(
    @GetOrgFromRequest() org: Organization,
    @Body() body: CreateVideoProjectDto
  ) {
    return this.autopilotService.createVideoProject(org.id, body);
  }

  @Post('/video-factory/:id/adapt')
  async adaptVideoProject(
    @GetOrgFromRequest() org: Organization,
    @Param('id') id: string
  ) {
    return this.autopilotService.adaptVideoProject(org.id, id);
  }

  // 5. Optimization Agent, Trend Radar & A/B Testing
  @Get('/optimizer/insights')
  async getInsights(@GetOrgFromRequest() org: Organization) {
    return this.autopilotService.getInsights(org.id);
  }

  @Post('/optimizer/analyze')
  async runAnalysis(@GetOrgFromRequest() org: Organization) {
    return this.autopilotService.runOptimizationAnalysis(org.id);
  }

  @Post('/optimizer/ab-test')
  async createAbTest(
    @GetOrgFromRequest() org: Organization,
    @Body() body: AbTestRequestDto
  ) {
    return this.autopilotService.generateAbTest(org.id, body);
  }

  // 6. BYOK — Personal AI API Keys Management
  @Get('/byok')
  async listKeys(@GetOrgFromRequest() org: Organization) {
    return this.autopilotService.listProviderKeys(org.id);
  }

  @Post('/byok')
  async upsertKey(
    @GetOrgFromRequest() org: Organization,
    @Body() body: UpsertProviderKeyDto
  ) {
    return this.autopilotService.upsertProviderKey(org.id, body);
  }

  @Delete('/byok/:provider')
  async deleteKey(
    @GetOrgFromRequest() org: Organization,
    @Param('provider') provider: string
  ) {
    return this.autopilotService.deleteProviderKey(org.id, provider);
  }

  // 7. Real Voice (ElevenLabs) & Video Render (Runway)
  @Post('/video-factory/:id/generate-voice')
  async generateVoice(
    @GetOrgFromRequest() org: Organization,
    @Param('id') id: string
  ) {
    return this.autopilotService.generateVoiceForVideo(org.id, id);
  }

  @Post('/video-factory/:id/render')
  async renderVideo(
    @GetOrgFromRequest() org: Organization,
    @Param('id') id: string
  ) {
    return this.autopilotService.triggerVideoRender(org.id, id);
  }

  @Post('/video-factory/:id/assemble-mp4')
  async assembleMp4(
    @GetOrgFromRequest() org: Organization,
    @Param('id') id: string
  ) {
    return this.autopilotService.assembleVideoMp4(org.id, id);
  }

  // 8. Full Autopilot Cron Manual Trigger
  @Post('/cron/run-now')
  async runAutopilotNow(@GetOrgFromRequest() org: Organization) {
    return this.autopilotCronService.runFullAutopilotCycle(org.id);
  }

  // 9. SaaS Quotas & Plan Usage
  @Get('/quotas')
  async getQuotas(@GetOrgFromRequest() org: Organization) {
    return this.autopilotService.getQuotas(org.id);
  }
}
