function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

export const sanityEnv = {
  projectId: () =>
    required(
      'SANITY_PROJECT_ID',
      process.env.SANITY_PROJECT_ID ?? process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
    ),
  dataset: () =>
    required(
      'SANITY_DATASET',
      process.env.SANITY_DATASET ?? process.env.NEXT_PUBLIC_SANITY_DATASET,
    ),
  readToken: () => process.env.SANITY_API_READ_TOKEN,
  apiVersion: '2025-01-01',
};
