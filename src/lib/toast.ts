import { toast } from "sonner";

const DEMO_DESCRIPTION =
  "Demo mode — this action updated local sample data only, not a production database.";

export const toasts = {
  demoSaved(message: string) {
    toast.success(message, { description: DEMO_DESCRIPTION });
  },
  success(message: string, description?: string) {
    toast.success(message, { description });
  },
  info(message: string, description?: string) {
    toast.info(message, { description });
  },
  error(message: string, description?: string) {
    toast.error(message, { description });
  },
  exportStarted(message: string) {
    toast.success(message, {
      description: "Generated locally from sample data for demonstration.",
    });
  },
  notConnected(feature: string) {
    toast.info(`${feature} is not connected yet`, {
      description:
        "This prototype stops at the API boundary. Connect the service layer to enable it.",
    });
  },
};
