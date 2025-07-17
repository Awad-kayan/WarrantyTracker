import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Checkbox } from "@/components/ui/checkbox";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  Star, 
  StarOff, 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  Plus,
  Search,
  Edit,
  Trash2,
  ClipboardList,
  Award,
  Clock,
  User,
  FileText,
  TrendingUp,
  Target
} from "lucide-react";

const qualityCheckSchema = z.object({
  deviceId: z.number().min(1, "Device is required"),
  checklistId: z.number().min(1, "Checklist is required"),
  overallRating: z.enum(["excellent", "good", "satisfactory", "needs_improvement", "poor"]).optional(),
  notes: z.string().optional(),
});

const qualityChecklistSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  deviceTypes: z.array(z.string()).default([]),
  minPassingScore: z.number().min(0).max(100).default(70),
  items: z.array(z.object({
    name: z.string().min(1, "Item name is required"),
    description: z.string().optional(),
    weight: z.number().min(1).max(100).default(1),
    required: z.boolean().default(false),
  })).min(1, "At least one checklist item is required"),
});

export default function QualityReview() {
  const [activeTab, setActiveTab] = useState("checks");
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddCheckOpen, setIsAddCheckOpen] = useState(false);
  const [isAddChecklistOpen, setIsAddChecklistOpen] = useState(false);
  const [selectedCheck, setSelectedCheck] = useState<any>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: qualityChecks = [], isLoading: isChecksLoading } = useQuery({
    queryKey: ["/api/quality/checks"],
  });

  const { data: qualityChecklists = [], isLoading: isChecklistsLoading } = useQuery({
    queryKey: ["/api/quality/checklists"],
  });

  const { data: devices = [], isLoading: isDevicesLoading } = useQuery({
    queryKey: ["/api/devices"],
  });

  const addCheckMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("/api/quality/checks", "POST", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quality/checks"] });
      setIsAddCheckOpen(false);
      checkForm.reset();
      toast({
        title: "Success",
        description: "Quality check created successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create quality check",
        variant: "destructive",
      });
    },
  });

  const addChecklistMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("/api/quality/checklists", "POST", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quality/checklists"] });
      setIsAddChecklistOpen(false);
      checklistForm.reset();
      toast({
        title: "Success",
        description: "Quality checklist created successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create quality checklist",
        variant: "destructive",
      });
    },
  });

  const checkForm = useForm({
    resolver: zodResolver(qualityCheckSchema),
    defaultValues: {
      deviceId: 0,
      checklistId: 0,
      overallRating: undefined,
      notes: "",
    },
  });

  const checklistForm = useForm({
    resolver: zodResolver(qualityChecklistSchema),
    defaultValues: {
      name: "",
      description: "",
      deviceTypes: [],
      minPassingScore: 70,
      items: [
        { name: "", description: "", weight: 1, required: false }
      ],
    },
  });

  const handleAddCheck = (data: any) => {
    addCheckMutation.mutate(data);
  };

  const handleAddChecklist = (data: any) => {
    addChecklistMutation.mutate(data);
  };

  const getRatingColor = (rating: string) => {
    switch (rating) {
      case "excellent": return "default";
      case "good": return "default";
      case "satisfactory": return "secondary";
      case "needs_improvement": return "destructive";
      case "poor": return "destructive";
      default: return "default";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending": return "secondary";
      case "approved": return "default";
      case "rejected": return "destructive";
      case "in_review": return "default";
      case "revision_required": return "destructive";
      default: return "default";
    }
  };

  const getRatingStars = (rating: string) => {
    const ratings = {
      excellent: 5,
      good: 4,
      satisfactory: 3,
      needs_improvement: 2,
      poor: 1,
    };
    
    const count = ratings[rating as keyof typeof ratings] || 0;
    return Array.from({ length: 5 }, (_, i) => 
      i < count ? <Star key={i} className="h-4 w-4 text-yellow-500 fill-current" /> : 
                 <StarOff key={i} className="h-4 w-4 text-gray-300" />
    );
  };

  const filteredChecks = qualityChecks.filter((check: any) => {
    return check.device?.model?.toLowerCase().includes(searchTerm.toLowerCase()) ||
           check.device?.brand?.toLowerCase().includes(searchTerm.toLowerCase()) ||
           check.checklist?.name?.toLowerCase().includes(searchTerm.toLowerCase());
  });

  // Calculate overview metrics
  const totalChecks = qualityChecks.length;
  const passedChecks = qualityChecks.filter((check: any) => check.status === 'approved').length;
  const failedChecks = qualityChecks.filter((check: any) => check.status === 'rejected').length;
  const pendingChecks = qualityChecks.filter((check: any) => check.status === 'pending' || check.status === 'in_review').length;
  const averageScore = qualityChecks.length > 0 ? 
    qualityChecks.reduce((sum: number, check: any) => sum + (check.score || 0), 0) / qualityChecks.length : 0;

  if (isChecksLoading || isChecklistsLoading || isDevicesLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Quality & Review System</h1>
            <p className="text-gray-600">Manage quality checks and reviews</p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="pb-2">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-gray-200 rounded w-1/2"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Quality & Review System</h1>
          <p className="text-gray-600">Manage quality checks and reviews</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={isAddCheckOpen} onOpenChange={setIsAddCheckOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                New Quality Check
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Quality Check</DialogTitle>
              </DialogHeader>
              <Form {...checkForm}>
                <form onSubmit={checkForm.handleSubmit(handleAddCheck)} className="space-y-4">
                  <FormField
                    control={checkForm.control}
                    name="deviceId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Device</FormLabel>
                        <Select onValueChange={(value) => field.onChange(parseInt(value))}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select device" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {devices.map((device: any) => (
                              <SelectItem key={device.id} value={device.id.toString()}>
                                {device.brand} {device.model} - {device.serialNumber}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={checkForm.control}
                    name="checklistId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Checklist</FormLabel>
                        <Select onValueChange={(value) => field.onChange(parseInt(value))}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select checklist" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {qualityChecklists.map((checklist: any) => (
                              <SelectItem key={checklist.id} value={checklist.id.toString()}>
                                {checklist.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={checkForm.control}
                    name="overallRating"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Overall Rating</FormLabel>
                        <Select onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select rating" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="excellent">Excellent</SelectItem>
                            <SelectItem value="good">Good</SelectItem>
                            <SelectItem value="satisfactory">Satisfactory</SelectItem>
                            <SelectItem value="needs_improvement">Needs Improvement</SelectItem>
                            <SelectItem value="poor">Poor</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={checkForm.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Notes</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Quality check notes" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setIsAddCheckOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={addCheckMutation.isPending}>
                      {addCheckMutation.isPending ? "Creating..." : "Create Check"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
          <Dialog open={isAddChecklistOpen} onOpenChange={setIsAddChecklistOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <ClipboardList className="h-4 w-4 mr-2" />
                New Checklist
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create Quality Checklist</DialogTitle>
              </DialogHeader>
              <Form {...checklistForm}>
                <form onSubmit={checklistForm.handleSubmit(handleAddChecklist)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={checklistForm.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Checklist name" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={checklistForm.control}
                      name="minPassingScore"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Min Passing Score (%)</FormLabel>
                          <FormControl>
                            <Input type="number" {...field} onChange={(e) => field.onChange(parseInt(e.target.value))} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={checklistForm.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Checklist description" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="space-y-2">
                    <Label>Checklist Items</Label>
                    <div className="space-y-2">
                      {checklistForm.watch("items").map((item, index) => (
                        <div key={index} className="flex items-center gap-2 p-2 border rounded">
                          <Input
                            placeholder="Item name"
                            value={item.name}
                            onChange={(e) => {
                              const items = checklistForm.getValues("items");
                              items[index].name = e.target.value;
                              checklistForm.setValue("items", items);
                            }}
                          />
                          <Input
                            type="number"
                            placeholder="Weight"
                            value={item.weight}
                            onChange={(e) => {
                              const items = checklistForm.getValues("items");
                              items[index].weight = parseInt(e.target.value);
                              checklistForm.setValue("items", items);
                            }}
                            className="w-20"
                          />
                          <Checkbox
                            checked={item.required}
                            onCheckedChange={(checked) => {
                              const items = checklistForm.getValues("items");
                              items[index].required = checked as boolean;
                              checklistForm.setValue("items", items);
                            }}
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const items = checklistForm.getValues("items");
                              items.splice(index, 1);
                              checklistForm.setValue("items", items);
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const items = checklistForm.getValues("items");
                          items.push({ name: "", description: "", weight: 1, required: false });
                          checklistForm.setValue("items", items);
                        }}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Item
                      </Button>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setIsAddChecklistOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={addChecklistMutation.isPending}>
                      {addChecklistMutation.isPending ? "Creating..." : "Create Checklist"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Checks</CardTitle>
            <ClipboardList className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalChecks}</div>
            <p className="text-xs text-muted-foreground">
              Quality checks performed
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Passed</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{passedChecks}</div>
            <p className="text-xs text-muted-foreground">
              Approved quality checks
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Failed</CardTitle>
            <XCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{failedChecks}</div>
            <p className="text-xs text-muted-foreground">
              Rejected quality checks
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{pendingChecks}</div>
            <p className="text-xs text-muted-foreground">
              Awaiting review
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Score</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{averageScore.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">
              Overall quality score
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="checks">Quality Checks</TabsTrigger>
          <TabsTrigger value="checklists">Checklists</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="checks" className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search quality checks..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredChecks.map((check: any) => (
              <Card key={check.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{check.device?.brand} {check.device?.model}</CardTitle>
                    <Badge variant={getStatusColor(check.status) as any}>
                      {check.status}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-600">{check.checklist?.name}</p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Overall Rating:</span>
                      <div className="flex items-center gap-1">
                        {check.overallRating && getRatingStars(check.overallRating)}
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Score:</span>
                      <span className="font-medium">{check.score || 0}%</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Performed by:</span>
                      <span className="text-sm">{check.performedBy?.firstName} {check.performedBy?.lastName}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Date:</span>
                      <span className="text-sm">{format(new Date(check.createdAt), "PPP")}</span>
                    </div>
                    {check.notes && (
                      <div className="mt-2">
                        <p className="text-sm text-gray-600">{check.notes}</p>
                      </div>
                    )}
                  </div>
                  <div className="flex justify-end gap-2 mt-4">
                    <Button size="sm" variant="outline" onClick={() => setSelectedCheck(check)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button size="sm" variant="outline">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="checklists" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {qualityChecklists.map((checklist: any) => (
              <Card key={checklist.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{checklist.name}</CardTitle>
                    <Badge variant={checklist.isActive ? "default" : "secondary"}>
                      {checklist.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-600">{checklist.description}</p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Items:</span>
                      <span className="font-medium">{checklist.items?.length || 0}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Min Score:</span>
                      <span className="font-medium">{checklist.minPassingScore}%</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Created:</span>
                      <span>{format(new Date(checklist.createdAt), "PPP")}</span>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 mt-4">
                    <Button size="sm" variant="outline">
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button size="sm" variant="outline">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Quality Trends</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-center text-gray-500 py-8">Quality trend analytics will be displayed here</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Performance by Checklist</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {qualityChecklists.map((checklist: any) => {
                    const checksForList = qualityChecks.filter((check: any) => check.checklistId === checklist.id);
                    const passRate = checksForList.length > 0 ? 
                      (checksForList.filter((check: any) => check.status === 'approved').length / checksForList.length) * 100 : 0;
                    
                    return (
                      <div key={checklist.id} className="flex items-center justify-between p-3 border rounded">
                        <div>
                          <p className="font-medium">{checklist.name}</p>
                          <p className="text-sm text-gray-600">{checksForList.length} checks</p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium">{passRate.toFixed(1)}%</p>
                          <p className="text-sm text-gray-600">Pass rate</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}