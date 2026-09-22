import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/api/client';
import type { ApiResponse } from '@/types/api';
import type { PackSelection } from './useDemoPack';

export interface DemoJob {
  status?: string;
  slug?: string;
  type?: string;
  step?: string;
  log?: string;
  processed?: number;
  total?: number;
  /** What the run was started with - absent on a job from an older build. */
  selection?: PackSelection | null;
}

/**
 * The site-wide import job, polled while it runs.
 *
 * An import belongs to the SITE, not to the tab that started it: a reload, a
 * second admin, or a closed modal all leave a run that nothing on screen
 * accounted for - the next Install then answered "Another import is already in
 * progress" with no way to see it. Polling stops as soon as the job is not
 * running, so an idle Demos page costs one request.
 */
export function useRunningImport() {
  const query = useQuery({
    queryKey: ['demo-job'],
    queryFn: () => apiFetch<ApiResponse<DemoJob>>('demo/progress').then((r) => r.data ?? {}),
    refetchInterval: (q) => (q.state.data?.status === 'running' ? 2500 : false),
  });

  return { job: query.data ?? null, isRunning: query.data?.status === 'running' };
}

/** Percent for a job row: the finished step's band, nudged by its own cursor. */
export function jobPercent(job: DemoJob | null): number {
  const bands: Record<string, [number, number]> = {
    init: [0, 6],
    terms: [6, 12],
    media: [12, 50],
    content: [50, 80],
    rewrite: [80, 90],
    settings: [90, 97],
    done: [100, 100],
  };
  const [start, end] = bands[job?.step ?? ''] ?? [0, 0];
  const total = job?.total ?? 0;
  const done = job?.processed ?? 0;
  return total > 0 && done < total ? Math.round(start + (end - start) * (done / total)) : end;
}
