import { createSanityClient } from '@cms/core/sanity-client';

export const sanityClient = createSanityClient({ useCdn: false });
