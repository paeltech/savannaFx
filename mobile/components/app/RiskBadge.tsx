import { Gauge } from 'lucide-react-native';
import { capitalize } from '../../lib/format';
import { Badge, type Tone } from '../ui';

const tones: Record<string, Tone> = { high: 'loss', medium: 'warning', low: 'gain' };

export default function RiskBadge({ level }: { level: string | null }) {
  if (!level) return null;
  return <Badge label={`${capitalize(level)} risk`} tone={tones[level] ?? 'neutral'} icon={Gauge} style={{ alignSelf: 'center' }} />;
}
