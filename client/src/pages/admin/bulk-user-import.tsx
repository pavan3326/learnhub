import { useState, useCallback } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { TopBar } from "@/components/top-bar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Upload,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  Users,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { Link } from "wouter";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Organization, BusinessUnit } from "@shared/schema";

interface ParsedUser {
  rowNumber: number;
  username: string;
  email: string;
  name: string;
  password: string;
  orgKey?: string;
  buKey?: string;
  jobRole?: string;
  jobTitle?: string;
  errors: string[];
  warnings: string[];
}

interface ImportResult {
  success: number;
  failed: number;
  errors: { row: number; message: string }[];
}

const JOB_ROLES = [
  "developer", "senior_developer", "tech_lead", "architect",
  "qa_tester", "test_lead", "qa_manager",
  "business_analyst", "senior_ba", "business_user",
  "product_manager", "product_owner",
  "project_manager", "delivery_manager", "team_lead", "engineering_manager",
  "trainer", "ld_specialist", "ld_manager", "content_author", "learner",
  "support_engineer", "devops_engineer", "data_analyst", "ux_designer"
];

const CSV_TEMPLATE = `username,email,name,password,org_key,bu_key,job_role,job_title
john.doe,john.doe@company.com,John Doe,Welcome123!,intellect-design-arena,global-functions,developer,Software Developer
jane.smith,jane.smith@company.com,Jane Smith,Welcome123!,intellect-design-arena,intellect-ai,trainer,Senior Trainer`;

export default function BulkUserImportPage() {
  const { toast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [parsedUsers, setParsedUsers] = useState<ParsedUser[]>([]);
  const [importProgress, setImportProgress] = useState(0);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);

  const { data: organizations } = useQuery<Organization[]>({
    queryKey: ["/api/admin/organizations"],
  });

  const { data: businessUnits } = useQuery<BusinessUnit[]>({
    queryKey: ["/api/admin/business-units"],
  });

  const orgKeys = organizations?.map(o => o.orgKey) || [];
  const buKeys = businessUnits?.map(b => b.buKey) || [];

  const parseCSVLine = (line: string): string[] => {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  };

  const parseCSV = useCallback((content: string): ParsedUser[] => {
    const lines = content.trim().split("\n");
    if (lines.length < 2) return [];

    const headers = parseCSVLine(lines[0]).map(h => h.toLowerCase().trim());
    const users: ParsedUser[] = [];

    for (let i = 1; i < lines.length; i++) {
      const values = parseCSVLine(lines[i]);
      const user: ParsedUser = {
        rowNumber: i + 1,
        username: "",
        email: "",
        name: "",
        password: "",
        errors: [],
        warnings: [],
      };

      headers.forEach((header, idx) => {
        const value = values[idx] || "";
        switch (header) {
          case "username": user.username = value; break;
          case "email": user.email = value; break;
          case "name": user.name = value; break;
          case "password": user.password = value; break;
          case "org_key": user.orgKey = value; break;
          case "bu_key": user.buKey = value; break;
          case "job_role": user.jobRole = value; break;
          case "job_title": user.jobTitle = value; break;
        }
      });

      // Validation
      if (!user.username) user.errors.push("Username is required");
      if (!user.email) user.errors.push("Email is required");
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email)) user.errors.push("Invalid email format");
      if (!user.name) user.errors.push("Name is required");
      if (!user.password) user.errors.push("Password is required");
      else if (user.password.length < 6) user.errors.push("Password must be at least 6 characters");

      if (user.orgKey && !orgKeys.includes(user.orgKey)) {
        user.errors.push(`Organization '${user.orgKey}' not found`);
      }
      if (user.buKey && !buKeys.includes(user.buKey)) {
        user.errors.push(`Business Unit '${user.buKey}' not found`);
      }
      if (user.jobRole && !JOB_ROLES.includes(user.jobRole)) {
        user.warnings.push(`Job role '${user.jobRole}' is not standard`);
      }

      users.push(user);
    }

    // Check for duplicates
    const usernames = new Set<string>();
    const emails = new Set<string>();
    users.forEach(user => {
      if (usernames.has(user.username)) {
        user.errors.push("Duplicate username in file");
      }
      usernames.add(user.username);
      if (emails.has(user.email)) {
        user.errors.push("Duplicate email in file");
      }
      emails.add(user.email);
    });

    return users;
  }, [orgKeys, buKeys]);

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0];
    if (!uploadedFile) return;

    setFile(uploadedFile);
    setImportResult(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const users = parseCSV(content);
      setParsedUsers(users);
    };
    reader.readAsText(uploadedFile);
  }, [parseCSV]);

  const importMutation = useMutation({
    mutationFn: async (users: ParsedUser[]) => {
      const validUsers = users.filter(u => u.errors.length === 0);
      const results: ImportResult = { success: 0, failed: 0, errors: [] };

      for (let i = 0; i < validUsers.length; i++) {
        const user = validUsers[i];
        setImportProgress(Math.round(((i + 1) / validUsers.length) * 100));

        try {
          await apiRequest("POST", "/api/admin/bulk-import-user", {
            username: user.username,
            email: user.email,
            name: user.name,
            password: user.password,
            orgKey: user.orgKey,
            buKey: user.buKey,
            jobRole: user.jobRole,
            jobTitle: user.jobTitle,
          });
          results.success++;
        } catch (error) {
          results.failed++;
          results.errors.push({
            row: user.rowNumber,
            message: error instanceof Error ? error.message : "Unknown error",
          });
        }
      }

      return results;
    },
    onSuccess: (result) => {
      setImportResult(result);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/user-org-assignments"] });
      toast({
        title: "Import Complete",
        description: `${result.success} users imported successfully, ${result.failed} failed.`,
      });
    },
    onError: (error: Error) => {
      toast({ title: "Import Failed", description: error.message, variant: "destructive" });
    },
  });

  const downloadTemplate = () => {
    const blob = new Blob([CSV_TEMPLATE], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "user_import_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const validCount = parsedUsers.filter(u => u.errors.length === 0).length;
  const errorCount = parsedUsers.filter(u => u.errors.length > 0).length;
  const warningCount = parsedUsers.filter(u => u.warnings.length > 0).length;

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Bulk User Import" breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Bulk User Import" }]} />

      <div className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/admin/users">
              <Button variant="outline" size="icon" data-testid="button-back-to-users">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <h2 className="text-lg font-semibold">Import Users from CSV</h2>
              <p className="text-sm text-muted-foreground">
                Upload a CSV file to create multiple users and optionally assign them to organizations
              </p>
            </div>
          </div>
          <Button variant="outline" onClick={downloadTemplate} data-testid="button-download-template">
            <Download className="h-4 w-4 mr-2" />
            Download Template
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5" />
                Upload CSV File
              </CardTitle>
              <CardDescription>
                Required columns: username, email, name, password. Optional: org_key, bu_key, job_role, job_title
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border-2 border-dashed rounded-lg p-8 text-center">
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="csv-upload"
                  data-testid="input-csv-upload"
                />
                <label htmlFor="csv-upload" className="cursor-pointer">
                  <FileSpreadsheet className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-sm font-medium mb-1">
                    {file ? file.name : "Click to upload or drag and drop"}
                  </p>
                  <p className="text-xs text-muted-foreground">CSV file up to 10MB</p>
                </label>
              </div>

              {parsedUsers.length > 0 && (
                <div className="mt-4 flex items-center gap-4">
                  <Badge variant={validCount > 0 ? "default" : "secondary"}>
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    {validCount} Valid
                  </Badge>
                  {errorCount > 0 && (
                    <Badge variant="destructive">
                      <XCircle className="h-3 w-3 mr-1" />
                      {errorCount} Errors
                    </Badge>
                  )}
                  {warningCount > 0 && (
                    <Badge variant="outline" className="text-amber-600 border-amber-600">
                      <AlertTriangle className="h-3 w-3 mr-1" />
                      {warningCount} Warnings
                    </Badge>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Import Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total Rows</span>
                  <span className="font-medium">{parsedUsers.length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Ready to Import</span>
                  <span className="font-medium text-green-600">{validCount}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">With Errors</span>
                  <span className="font-medium text-red-600">{errorCount}</span>
                </div>
              </div>

              {importMutation.isPending && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Importing...</span>
                    <span>{importProgress}%</span>
                  </div>
                  <Progress value={importProgress} />
                </div>
              )}

              <Button
                className="w-full"
                disabled={validCount === 0 || importMutation.isPending}
                onClick={() => importMutation.mutate(parsedUsers)}
                data-testid="button-import-users"
              >
                {importMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Importing...
                  </>
                ) : (
                  <>
                    <ArrowRight className="h-4 w-4 mr-2" />
                    Import {validCount} Users
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        {importResult && (
          <Alert variant={importResult.failed > 0 ? "destructive" : "default"}>
            <CheckCircle2 className="h-4 w-4" />
            <AlertTitle>Import Complete</AlertTitle>
            <AlertDescription>
              Successfully imported {importResult.success} users.
              {importResult.failed > 0 && ` ${importResult.failed} failed.`}
            </AlertDescription>
          </Alert>
        )}

        {parsedUsers.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Preview ({parsedUsers.length} rows)</CardTitle>
              <CardDescription>Review the data before importing</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border rounded-lg overflow-auto max-h-[400px]">
                <Table>
                  <TableHeader className="sticky top-0 bg-card z-10">
                    <TableRow className="bg-muted/50">
                      <TableHead className="w-12">Row</TableHead>
                      <TableHead>Username</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Org Key</TableHead>
                      <TableHead>BU Key</TableHead>
                      <TableHead>Job Role</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {parsedUsers.map((user) => (
                      <TableRow
                        key={user.rowNumber}
                        className={user.errors.length > 0 ? "bg-red-50 dark:bg-red-950/20" : ""}
                        data-testid={`row-user-${user.rowNumber}`}
                      >
                        <TableCell className="font-mono text-xs">{user.rowNumber}</TableCell>
                        <TableCell className="font-medium">{user.username}</TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>{user.name}</TableCell>
                        <TableCell>{user.orgKey || "-"}</TableCell>
                        <TableCell>{user.buKey || "-"}</TableCell>
                        <TableCell>{user.jobRole || "-"}</TableCell>
                        <TableCell>
                          {user.errors.length > 0 ? (
                            <div className="space-y-1">
                              {user.errors.map((err, i) => (
                                <Badge key={i} variant="destructive" className="text-xs">
                                  {err}
                                </Badge>
                              ))}
                            </div>
                          ) : user.warnings.length > 0 ? (
                            <Badge variant="outline" className="text-amber-600 border-amber-600 text-xs">
                              Warning
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="text-xs">
                              <CheckCircle2 className="h-3 w-3 mr-1" />
                              Ready
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
