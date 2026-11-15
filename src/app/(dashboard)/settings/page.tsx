"use client";

import * as React from "react";
import { PageHeader } from "@/components/common/page-header";
import { DatabaseBadge } from "@/components/common/demo-badge";
import { ErrorState } from "@/components/common/error-state";
import { PageSkeleton } from "@/components/common/loading-state";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAuth } from "@/lib/auth";
import { toasts } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { SUPPORT_EMAIL } from "@/constants/app";
import { DEFAULT_RISK_THRESHOLDS } from "@/constants/risk";
import { useSettings, useUpdateSettings, useUpdateRiskThresholds } from "@/hooks/use-settings";
import type { RiskThresholds } from "@/types/risk";

const TABS = [
  { value: "organisation", label: "Organisation" },
  { value: "risk", label: "Risk rules" },
  { value: "notifications", label: "Notifications" },
] as const;

type TabValue = (typeof TABS)[number]["value"];

export default function SettingsPage() {
  const { can } = useAuth();

  if (!can("settings.manage")) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Settings"
          description="Organisation and risk configuration."
          badges={<DatabaseBadge />}
        />
        <ErrorState
          title="Access denied"
          description="Your role does not have permission to manage organisation settings."
        />
      </div>
    );
  }

  const settingsQuery = useSettings();
  const updateSettings = useUpdateSettings();
  const updateRiskThresholds = useUpdateRiskThresholds();

  const [tab, setTab] = React.useState<TabValue>("organisation");
  const [orgName, setOrgName] = React.useState("");
  const [riskHigh, setRiskHigh] = React.useState(DEFAULT_RISK_THRESHOLDS.high);
  const [riskMedium, setRiskMedium] = React.useState(
    DEFAULT_RISK_THRESHOLDS.medium
  );

  const settings = settingsQuery.data;
  const isLoading = settingsQuery.isLoading;
  const isError = settingsQuery.isError;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Settings"
          description="Organisation and risk configuration."
          badges={<DatabaseBadge />}
        />
        <PageSkeleton />
      </div>
    );
  }

  if (isError || !settings) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Settings"
          description="Organisation and risk configuration."
          badges={<DatabaseBadge />}
        />
        <ErrorState onRetry={() => settingsQuery.refetch()} />
      </div>
    );
  }

  React.useEffect(() => {
    setOrgName(settings.organization.name);
    setRiskHigh(settings.risk.thresholds.high);
    setRiskMedium(settings.risk.thresholds.medium);
  }, [settings]);

  const handleSaveOrganisation = () => {
    updateSettings.mutate({
      organization: { ...settings.organization, name: orgName },
    });
  };

  const handleSaveRisk = () => {
    updateRiskThresholds.mutate({
      high: riskHigh,
      medium: riskMedium,
    } as RiskThresholds);
  };

  function handleNotificationToggle() {
    toasts.notConnected("Notification integrations");
  }

  return (
    <>
      <PageHeader
        title="Settings"
        description="Organisation and risk configuration."
        badges={<DatabaseBadge />}
      />

      <Tabs value={tab} onValueChange={(value) => setTab(value as TabValue)} className="w-full">
        <TabsList>
          {TABS.map((tabItem) => (
            <TabsTrigger key={tabItem.value} value={tabItem.value}>
              {tabItem.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="organisation" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Organisation</CardTitle>
              <CardDescription>
                Organisation details shown across the platform.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-2">
                  <Label>Organisation name</Label>
                  <Input
                    value={orgName}
                    onChange={(event) => setOrgName(event.target.value)}
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Used in report headers and email footers.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>Plan tier</Label>
                  <Input value="Business" readOnly />
                  <p className="text-[11px] text-muted-foreground">
                    Current subscription tier.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>Support email</Label>
                  <Input value={SUPPORT_EMAIL} readOnly />
                  <p className="text-[11px] text-muted-foreground">
                    Default support contact address.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>CSM team</Label>
                  <Input value="Customer Success — EMEA" readOnly />
                  <p className="text-[11px] text-muted-foreground">
                    Assigned customer success team.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  onClick={handleSaveOrganisation}
                  disabled={updateSettings.isPending}
                >
                  Save changes
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="risk" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Risk rules</CardTitle>
              <CardDescription>
                Thresholds used to classify customer churn risk.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>High-risk threshold</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={riskHigh}
                  onChange={(event) =>
                    setRiskHigh(Number(event.target.value || 0))
                  }
                />
                <p className="text-[11px] text-muted-foreground">
                  Accounts at or above this probability are classed as high
                  risk.
                </p>
              </div>
              <div className="space-y-2">
                <Label>Medium-risk threshold</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={riskMedium}
                  onChange={(event) =>
                    setRiskMedium(Number(event.target.value || 0))
                  }
                />
                <p className="text-[11px] text-muted-foreground">
                  Accounts between the medium and high thresholds are classed
                  as medium risk.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  onClick={handleSaveRisk}
                  disabled={updateRiskThresholds.isPending}
                >
                  Save thresholds
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Notifications</CardTitle>
              <CardDescription>
                Alert routing and digest preferences.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Email alerts</Label>
                    <p className="text-[11px] text-muted-foreground">
                      Receive alert notifications by email.
                    </p>
                  </div>
                  <Switch
                    checked={settings.notifications.emailAlerts}
                    onCheckedChange={handleNotificationToggle}
                    aria-label="Email alerts"
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Slack</Label>
                    <p className="text-[11px] text-muted-foreground">
                      Route alerts to a Slack channel.
                    </p>
                  </div>
                  <Switch
                    checked={false}
                    onCheckedChange={handleNotificationToggle}
                    aria-label="Slack"
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Webhook</Label>
                    <p className="text-[11px] text-muted-foreground">
                      POST alert events to a webhook endpoint.
                    </p>
                  </div>
                  <Switch
                    checked={false}
                    onCheckedChange={handleNotificationToggle}
                    aria-label="Webhook"
                  />
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Notification integrations are not connected in this demo.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </>
  );
}
