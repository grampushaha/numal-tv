export interface NoticePopupStep {
  step: string;
  title: string;
  description: string;
}

export interface NoticePopupCta {
  label: string;
  url: string;
  sponsored?: boolean;
}

export interface NoticePopupConfig {
  enabled: boolean;
  id: string;
  badge?: string;
  title: string;
  subtitle?: string;
  imageUrl?: string;
  steps?: NoticePopupStep[];
  cta?: NoticePopupCta | null;
  disclosureText?: string;
  requireParentMode?: boolean;
}
