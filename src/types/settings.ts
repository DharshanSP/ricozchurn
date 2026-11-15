import type { RiskThresholds } from "@/types/risk";

export interface OrganizationSettings {
  name: string;
  domain: string;
  industry: string;
  timezone: string;
  dateFormat: string;
  currency: string;
}

export interface RiskSettings {
  thresholds: RiskThresholds;
  updatedAt: string;
  updatedBy: string;
}

export interface NotificationSettings {
  emailAlerts: boolean;
  criticalOnly: boolean;
  highRiskDigest: boolean;
  interventionReminders: boolean;
  importFailures: boolean;
  modelWarnings: boolean;
  digestFrequency: "daily" | "weekly" | "never";
}

export interface ImportSettings {
  allowedFormats: string[];
  maxFileMb: number;
  duplicateStrategy: "skip" | "overwrite" | "review";
  requireMappingReview: boolean;
  autoRefresh: boolean;
}

export interface SecuritySettings {
  ssoEnabled: boolean;
  mfaRequired: boolean;
  sessionTimeoutMinutes: number;
  ipAllowlist: string[];
}

export interface ModelConfig {
  activeModelName: string;
  activeVersion: string;
  scoringCadence: "hourly" | "daily" | "weekly";
  predictionHorizonDays: number;
  autoRetrain: boolean;
  minTrainingRecords: number;
}

export interface AppSettings {
  organization: OrganizationSettings;
  risk: RiskSettings;
  notifications: NotificationSettings;
  imports: ImportSettings;
  security: SecuritySettings;
  model: ModelConfig;
}
