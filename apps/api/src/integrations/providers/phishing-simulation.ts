// Keep this provider surface explicit so implementations can be replaced independently.
export {
  type Campaign,
  type CreateCampaign,
  PhishingApiError,
  type Recipient,
  type RecipientResult,
  type ReportActivity,
  type ReportTotals,
  type RiskyActionEvent,
  type Scenario,
  createPhishingClient,
  isPhishingRiskyActionEvent,
} from "@mentingo/phishing-simulation-sdk";
