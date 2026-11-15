import "server-only";

import type { SessionUser } from "@/types/user";
import {
  getCustomerOptions,
  getCustomerProfile,
  listCustomers,
} from "./customers";
import {
  createIntervention,
  getIntervention,
  listInterventions,
  updateInterventionStatus,
  addInterventionNote,
} from "./interventions";
import {
  appendAuditRecord,
  createImport,
  createUser,
  getAlertCounts,
  getDataSummary,
  getSettings,
  getValidationReport,
  listAlerts,
  listAuditLogs,
  listDatasets,
  listImports,
  listUsers,
  toggleUserStatus,
  updateAlert,
  acknowledgeOpenAlerts,
  updateRiskThresholds,
  updateSettings,
  updateUser,
} from "./content";
import {
  getDashboard,
  getDriftIndicators,
  getModelOverview,
  getModelVersions,
  getMonitoringSeries,
  getMonitoringSummary,
  getReportPayload,
  getReports,
  getRiskAnalysis,
  activateModelVersion,
} from "./metrics";
import {
  getAllPredictionDetails,
  getPredictionDetail,
  listPredictions,
  reviewPrediction,
} from "./predictions";
import { DataApiError } from "./shared";

export { appendAuditRecord, DataApiError };

export async function runDatabaseAction(
  action: unknown,
  input: unknown,
  actor: SessionUser
): Promise<unknown> {
  if (typeof action !== "string") {
    throw new DataApiError("An API action is required.");
  }
  switch (action) {
    case "customers.list":
      return listCustomers(input);
    case "customers.profile":
      return getCustomerProfile(input);
    case "customers.options":
      return getCustomerOptions();
    case "predictions.list":
      return listPredictions(input);
    case "predictions.detail":
      return getPredictionDetail(input);
    case "predictions.all-details":
      return getAllPredictionDetails();
    case "predictions.review":
      return reviewPrediction(input, actor);
    case "interventions.list":
      return listInterventions(input);
    case "interventions.get":
      return getIntervention(input);
    case "interventions.create":
      return createIntervention(input, actor);
    case "interventions.update-status":
      return updateInterventionStatus(input, actor);
    case "interventions.add-note":
      return addInterventionNote(input, actor);
    case "alerts.list":
      return listAlerts(input);
    case "alerts.counts":
      return getAlertCounts();
    case "alerts.update":
      return updateAlert(input);
    case "alerts.acknowledge-open":
      return acknowledgeOpenAlerts();
    case "users.list":
      return listUsers(input);
    case "users.create":
      return createUser(input);
    case "users.update":
      return updateUser(input);
    case "users.toggle-status":
      return toggleUserStatus(input);
    case "audit.list":
      return listAuditLogs(input);
    case "datasets.list":
      return listDatasets();
    case "datasets.imports":
      return listImports();
    case "datasets.summary":
      return getDataSummary();
    case "datasets.validation":
      return getValidationReport(input);
    case "datasets.create-import":
      return createImport(input, actor);
    case "settings.get":
      return getSettings();
    case "settings.update-risk":
      return updateRiskThresholds(input, actor);
    case "settings.update":
      return updateSettings(input, actor);
    case "dashboard.get":
      return getDashboard();
    case "analytics.reports":
      return getReports();
    case "analytics.report":
      return getReportPayload(input);
    case "models.overview":
      return getModelOverview();
    case "models.versions":
      return getModelVersions();
    case "models.monitoring":
      return getMonitoringSeries();
    case "models.drift":
      return getDriftIndicators();
    case "models.summary":
      return getMonitoringSummary();
    case "models.activate":
      return activateModelVersion(input, actor);
    case "risk.analysis":
      return getRiskAnalysis();
    default:
      throw new DataApiError(`Unsupported API action: ${action}`, 404);
  }
}
