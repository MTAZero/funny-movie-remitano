/** BullMQ queue for post-share enrichment (oEmbed + socket notify). */
export const VIDEO_ENRICHMENT_QUEUE = 'video-enrichment' as const;

/** Stored until the background job resolves title/description from oEmbed. */
export const VIDEO_TITLE_PENDING = 'Processing…';
