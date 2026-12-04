import type { WorkType } from "@/generated/prisma/client";

export type ExternalOffer = {
  externalId: string;
  title: string;
  description: string;
  companyName: string;
  companyWebsite?: string;
  domain: string;
  locationText?: string;
  countryCode?: string;
  city?: string;
  workType: WorkType;
  paid?: boolean;
  salaryAmount?: number;
  salaryCurrency?: string;
  deadline?: Date;
  startDate?: Date;
  publishedAt?: Date;
  url: string;
  tags?: string[];
  isInternship?: boolean;
};

export interface JobSource {
  key: string;
  name: string;
  enabled(): boolean;
  fetchOffers(): Promise<ExternalOffer[]>;
}
