import { FAQ, Methodology } from '@/components/site';
import { Workspace } from '@/components/workspace';
import { config } from '@/server/config';

export default function Home() {
  return <><Workspace bookingLink={config().bookingLink} /><Methodology /><FAQ /></>;
}
