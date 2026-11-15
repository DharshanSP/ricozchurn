import { toast } from "sonner";

export const toasts = {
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
      description: "The file was generated in your browser from database results.",
    });
  },
  notConnected(feature: string) {
    toast.info(`${feature} is not connected yet`, {
      description:
        "This feature is not configured for this workspace yet.",
    });
  },
};
