import { Metadata } from 'next';
import { AutopilotDashboard } from '@gitroom/frontend/components/autopilot/autopilot.dashboard';

export const metadata: Metadata = {
  title: 'PulseFlow AI — Marketing Autopilot',
  description:
    'PulseFlow AI : Agent marketing autonome, planificateur 30 jours, usine vidéo IA, adaptation multi-formats et BYOK.',
};

export default function AutopilotPage() {
  return <AutopilotDashboard />;
}
