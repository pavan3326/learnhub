import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Settings, Database, Workflow, Shield, Globe } from "lucide-react";

export default function CMSSettings() {
  return (
    <div className="flex flex-col h-full" data-testid="cms-settings">
      <div className="flex-1 overflow-auto p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-page-title">CMS Settings</h1>
        <p className="text-muted-foreground">Configure content management settings</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="hover-elevate">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Workflow className="h-5 w-5" />
              Workflow Settings
            </CardTitle>
            <CardDescription>Configure content approval workflows</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Define custom workflow states and approval processes for your content.
            </p>
          </CardContent>
        </Card>

        <Card className="hover-elevate">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Permissions
            </CardTitle>
            <CardDescription>Manage content access permissions</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Control who can create, edit, review, and publish content.
            </p>
          </CardContent>
        </Card>

        <Card className="hover-elevate">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Content Schema
            </CardTitle>
            <CardDescription>Manage content types and structures</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Define custom fields and content types for your learning materials.
            </p>
          </CardContent>
        </Card>

        <Card className="hover-elevate">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5" />
              Publishing
            </CardTitle>
            <CardDescription>Configure publishing settings</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Set up publishing channels, schedules, and distribution rules.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            System Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div>
              <p className="font-medium">Content Versioning</p>
              <p className="text-sm text-muted-foreground">Automatically version content on publish</p>
            </div>
            <span className="text-sm text-green-600">Enabled</span>
          </div>
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div>
              <p className="font-medium">Workflow Logging</p>
              <p className="text-sm text-muted-foreground">Track all content state changes</p>
            </div>
            <span className="text-sm text-green-600">Enabled</span>
          </div>
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div>
              <p className="font-medium">Content Reuse</p>
              <p className="text-sm text-muted-foreground">Allow modules and units to be reused across products</p>
            </div>
            <span className="text-sm text-green-600">Enabled</span>
          </div>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
