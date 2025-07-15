import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Upload, Palette, Moon, Sun, Eye, Save, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { SystemSettings } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";

const brandingSchema = z.object({
  logoUrl: z.string().optional(),
  primaryColor: z.string().regex(/^#[0-9A-F]{6}$/i, "Invalid hex color format"),
  accentColor: z.string().regex(/^#[0-9A-F]{6}$/i, "Invalid hex color format"),
  showLogoInHeader: z.boolean(),
  darkMode: z.boolean(),
});

type BrandingForm = z.infer<typeof brandingSchema>;

const DEFAULT_SETTINGS: BrandingForm = {
  logoUrl: "",
  primaryColor: "#2563eb",
  accentColor: "#7c3aed",
  showLogoInHeader: true,
  darkMode: false,
};

export default function Branding() {
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const formInitialized = useRef(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery({
    queryKey: ["/api/admin/system-settings"],
  });

  const updateMutation = useMutation({
    mutationFn: async (data: Partial<BrandingForm>) => {
      return await apiRequest("PATCH", "/api/admin/system-settings", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/system-settings"] });
      toast({
        title: "Success",
        description: "Branding settings updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const form = useForm<BrandingForm>({
    resolver: zodResolver(brandingSchema),
    defaultValues: DEFAULT_SETTINGS,
  });

  // Update form when settings are loaded
  useEffect(() => {
    if (settings && !formInitialized.current) {
      form.reset({
        logoUrl: settings.logoUrl || "",
        primaryColor: settings.primaryColor || "#2563eb",
        accentColor: settings.accentColor || "#7c3aed",
        showLogoInHeader: settings.showLogoInHeader !== false,
        darkMode: settings.darkMode || false,
      });
      formInitialized.current = true;
    }
  }, [settings, form]);

  const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        toast({
          title: "Error",
          description: "Logo file size must be less than 5MB",
          variant: "destructive",
        });
        return;
      }
      
      if (!file.type.startsWith('image/')) {
        toast({
          title: "Error",
          description: "Please select a valid image file",
          variant: "destructive",
        });
        return;
      }
      
      setLogoFile(file);
      
      // Create preview URL
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        form.setValue("logoUrl", dataUrl);
      };
      reader.readAsDataURL(file);
    }
  };

  const applyPreview = () => {
    const values = form.getValues();
    
    // Apply CSS custom properties for preview
    const root = document.documentElement;
    root.style.setProperty('--primary-color', values.primaryColor);
    root.style.setProperty('--accent-color', values.accentColor);
    
    // Apply dark mode
    if (values.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    
    setPreviewMode(true);
    toast({
      title: "Preview Applied",
      description: "Changes are now visible in preview mode",
    });
  };

  const resetPreview = () => {
    const root = document.documentElement;
    root.style.removeProperty('--primary-color');
    root.style.removeProperty('--accent-color');
    root.classList.remove('dark');
    setPreviewMode(false);
    
    toast({
      title: "Preview Reset",
      description: "Reverted to current saved settings",
    });
  };

  const onSubmit = (data: BrandingForm) => {
    updateMutation.mutate(data);
    setPreviewMode(false);
  };

  const resetToDefaults = () => {
    form.reset(DEFAULT_SETTINGS);
    toast({
      title: "Reset",
      description: "Form reset to default values",
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Branding</h1>
            <p className="text-gray-600">Customize your application's appearance</p>
          </div>
        </div>
        <div className="grid gap-6">
          <Card className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
              <div className="h-10 bg-gray-200 rounded mb-4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/3"></div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Branding</h1>
          <p className="text-gray-600">Customize your application's appearance</p>
        </div>
        <div className="flex items-center gap-2">
          {previewMode && (
            <Badge variant="secondary" className="animate-pulse">
              <Eye className="w-3 h-3 mr-1" />
              Preview Mode
            </Badge>
          )}
          <Button
            variant="outline"
            onClick={previewMode ? resetPreview : applyPreview}
            disabled={!form.formState.isDirty && !previewMode}
          >
            {previewMode ? (
              <>
                <RotateCcw className="w-4 h-4 mr-2" />
                Reset Preview
              </>
            ) : (
              <>
                <Eye className="w-4 h-4 mr-2" />
                Preview Changes
              </>
            )}
          </Button>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Logo Settings */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="w-5 h-5" />
                  Logo Settings
                </CardTitle>
                <CardDescription>
                  Upload and configure your organization's logo
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="logo-upload">Logo Image</Label>
                  <div className="mt-2 space-y-2">
                    <Input
                      id="logo-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="cursor-pointer"
                    />
                    {form.watch("logoUrl") && (
                      <div className="p-4 border rounded-lg bg-gray-50">
                        <img
                          src={form.watch("logoUrl")}
                          alt="Logo preview"
                          className="max-h-16 max-w-full object-contain"
                        />
                      </div>
                    )}
                  </div>
                </div>

                <FormField
                  control={form.control}
                  name="showLogoInHeader"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Show Logo in Header</FormLabel>
                        <FormDescription>
                          Display the logo in the application header
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Color Settings */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Palette className="w-5 h-5" />
                  Color Theme
                </CardTitle>
                <CardDescription>
                  Customize the color scheme of your application
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="primaryColor"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Primary Color</FormLabel>
                      <FormControl>
                        <div className="flex items-center gap-2">
                          <Input
                            type="color"
                            className="w-12 h-10 p-1 border-2"
                            {...field}
                          />
                          <Input
                            type="text"
                            placeholder="#2563eb"
                            className="flex-1 font-mono"
                            {...field}
                          />
                        </div>
                      </FormControl>
                      <FormDescription>
                        Main color used for buttons, links, and highlights
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="accentColor"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Accent Color</FormLabel>
                      <FormControl>
                        <div className="flex items-center gap-2">
                          <Input
                            type="color"
                            className="w-12 h-10 p-1 border-2"
                            {...field}
                          />
                          <Input
                            type="text"
                            placeholder="#7c3aed"
                            className="flex-1 font-mono"
                            {...field}
                          />
                        </div>
                      </FormControl>
                      <FormDescription>
                        Secondary color for badges, accents, and hover states
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="darkMode"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Dark Mode</FormLabel>
                        <FormDescription>
                          Enable dark theme for the application
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          </div>

          {/* Color Preview */}
          <Card>
            <CardHeader>
              <CardTitle>Color Preview</CardTitle>
              <CardDescription>
                See how your color choices will look in different contexts
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label>Primary Color Examples</Label>
                  <div className="space-y-2">
                    <Button 
                      style={{ backgroundColor: form.watch("primaryColor") }}
                      className="w-full text-white"
                    >
                      Primary Button
                    </Button>
                    <div 
                      className="w-full h-8 rounded border"
                      style={{ backgroundColor: form.watch("primaryColor") + "20" }}
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label>Accent Color Examples</Label>
                  <div className="space-y-2">
                    <Badge 
                      style={{ backgroundColor: form.watch("accentColor") }}
                      className="text-white"
                    >
                      Accent Badge
                    </Badge>
                    <div 
                      className="w-full h-8 rounded border"
                      style={{ backgroundColor: form.watch("accentColor") + "20" }}
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label>Combined Usage</Label>
                  <div className="p-4 rounded border bg-gray-50">
                    <h4 
                      className="font-semibold mb-2"
                      style={{ color: form.watch("primaryColor") }}
                    >
                      Sample Header
                    </h4>
                    <Badge 
                      style={{ backgroundColor: form.watch("accentColor") }}
                      className="text-white text-xs"
                    >
                      Status
                    </Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={resetToDefaults}
            >
              Reset to Defaults
            </Button>
            <div className="flex gap-2">
              <Button
                type="submit"
                disabled={updateMutation.isPending}
              >
                <Save className="w-4 h-4 mr-2" />
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </div>
        </form>
      </Form>
    </div>
  );
}