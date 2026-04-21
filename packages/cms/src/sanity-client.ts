import { createClient, type SanityClient } from '@sanity/client';
import { sanityEnv } from './env';

export function createSanityClient(opts: { useCdn?: boolean; token?: string } = {}): SanityClient {
  return createClient({
    projectId: sanityEnv.projectId(),
    dataset: sanityEnv.dataset(),
    apiVersion: sanityEnv.apiVersion,
    useCdn: opts.useCdn ?? false,
    token: opts.token,
    perspective: 'published',
  });
}
