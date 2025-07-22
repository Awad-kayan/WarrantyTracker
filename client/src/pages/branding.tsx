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
import { useTheme } from "@/contexts/theme-context";

const brandingSchema = z.object({
  logoUrl: z.string().optional(),
  primaryColor: z.string().regex(/^#[0-9A-F]{6}$/i, "Invalid hex color format"),
  accentColor: z.string().regex(/^#[0-9A-F]{6}$/i, "Invalid hex color format"),
  showLogoInHeader: z.boolean(),
  darkMode: z.boolean(),
  domainName: z.string().optional(),
  websiteTitle: z.string().optional(),
  baseUrl: z.string().url().optional().or(z.literal("")),
});

type BrandingForm = z.infer<typeof brandingSchema>;

const DEFAULT_SETTINGS: BrandingForm = {
  logoUrl: "",
  primaryColor: "#2563eb",
  accentColor: "#7c3aed",
  showLogoInHeader: true,
  darkMode: false,
  domainName: "",
  websiteTitle: "Warranty Management System",
  baseUrl: "",
};

export default function Branding() {
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const formInitialized = useRef(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { applyTheme } = useTheme();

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
        logoUrl: settings?.logoUrl || "",
        primaryColor: settings?.primaryColor || "#2563eb",
        accentColor: settings?.accentColor || "#7c3aed",
        showLogoInHeader: settings?.showLogoInHeader !== false,
        darkMode: settings?.darkMode || false,
        domainName: settings?.domainName || "",
        websiteTitle: settings?.websiteTitle || "Warranty Management System",
        baseUrl: settings?.baseUrl || "",
      });
      formInitialized.current = true;
      
      // Apply the loaded settings immediately
      applyBrandingSettings(settings);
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

  const hexToHsl = (hex: string) => {
    const r = parseInt(hex.substr(1, 2), 16) / 255;
    const g = parseInt(hex.substr(3, 2), 16) / 255;
    const b = parseInt(hex.substr(5, 2), 16) / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;

    if (max === min) {
      h = s = 0; // achromatic
    } else {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
        default: h = 0; break;
      }
      h /= 6;
    }

    return `${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%`;
  };

  const applyPreview = () => {
    const values = form.getValues();
    
    // Apply CSS custom properties for preview
    const root = document.documentElement;
    root.style.setProperty('--primary', `hsl(${hexToHsl(values.primaryColor)})`);
    root.style.setProperty('--primary-blue', `hsl(${hexToHsl(values.primaryColor)})`);
    root.style.setProperty('--primary-hover', `hsl(${hexToHsl(values.primaryColor)})`);
    root.style.setProperty('--accent', `hsl(${hexToHsl(values.accentColor)})`);
    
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
    root.style.removeProperty('--primary');
    root.style.removeProperty('--primary-blue');
    root.style.removeProperty('--primary-hover');
    root.style.removeProperty('--accent');
    root.classList.remove('dark');
    setPreviewMode(false);
    
    // Reapply saved settings if they exist
    if (settings) {
      applyBrandingSettings(settings);
    }
    
    toast({
      title: "Preview Reset",
      description: "Reverted to current saved settings",
    });
  };

  const applyBrandingSettings = (settings: any) => {
    if (!settings) return;
    
    const root = document.documentElement;
    
    if (settings.primaryColor) {
      root.style.setProperty('--primary', `hsl(${hexToHsl(settings.primaryColor)})`);
      root.style.setProperty('--primary-blue', `hsl(${hexToHsl(settings.primaryColor)})`);
      root.style.setProperty('--primary-hover', `hsl(${hexToHsl(settings.primaryColor)})`);
    }
    
    if (settings.accentColor) {
      root.style.setProperty('--accent', `hsl(${hexToHsl(settings.accentColor)})`);
    }
    
    if (settings.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  };

  const onSubmit = (data: BrandingForm) => {
    updateMutation.mutate(data, {
      onSuccess: () => {
        setPreviewMode(false);
        // Apply the saved settings immediately using the context
        applyTheme(data);
        // Also invalidate the system settings query to refresh the theme provider
        queryClient.invalidateQueries({ queryKey: ["/api/admin/system-settings"] });
      }
    });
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
      {/* Header with Gradient Background */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-violet-600 via-blue-600 to-cyan-700 p-8 text-white shadow-2xl">
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-12 -translate-x-12"></div>
        
        <div className="relative z-10 flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold tracking-tight mb-2 bg-gradient-to-r from-white to-violet-100 bg-clip-text text-transparent">
              Branding & Customization
            </h1>
            <p className="text-violet-100 text-lg">
              Customize your organization's visual identity and theme preferences
            </p>
          </div>
          <div className="flex items-center gap-2">
            {previewMode && (
              <Badge className="bg-white/20 backdrop-blur-sm border-white/30 text-white animate-pulse">
                <Eye className="w-3 h-3 mr-1" />
                Preview Mode
              </Badge>
            )}
            <Button
              variant="outline"
              onClick={previewMode ? resetPreview : applyPreview}
              disabled={!form.formState.isDirty && !previewMode}
              className="bg-white/20 backdrop-blur-sm border-white/30 text-white hover:bg-white/30 transition-all"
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
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Domain Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                🌐 Domain Settings
              </CardTitle>
              <CardDescription>
                Configure your website domain and basic information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="domainName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Domain Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="example.com"
                        {...field}
                        value={field.value || ""}
                      />
                    </FormControl>
                    <FormDescription>
                      The domain name for your website (without http://)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="websiteTitle"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Website Title</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Warranty Management System"
                        {...field}
                        value={field.value || ""}
                      />
                    </FormControl>
                    <FormDescription>
                      The title displayed in browser tabs and headers
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="baseUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Base URL</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="https://example.com"
                        {...field}
                        value={field.value || ""}
                      />
                    </FormControl>
                    <FormDescription>
                      The full URL for your website (used for links and emails)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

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