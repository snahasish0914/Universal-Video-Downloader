export type ExtractStream = {
  url: string;
  qualityLabel?: string;
  format: string;
  isAudioOnly?: boolean;
  hasAudio?: boolean;
  hasVideo?: boolean;
  codec?: string;
  size?: number | null;
};

export type ExtractResponse = {
  title?: string;
  duration?: number;
  thumbnail?: string;
  author?: string;
  platform?: string;
  streams: ExtractStream[];
  requiresAuth?: boolean;
  error?: string;
};
