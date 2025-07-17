import { toast } from "@/hooks/use-toast";

// Enhanced error handling for API responses
export function handleDeleteError(error: any) {
  console.error("Delete error:", error);
  
  if (error.message.includes("Access denied") || 
      error.message.includes("Admin role required") ||
      error.message.includes("You don't have permission")) {
    toast({
      title: "Access Denied",
      description: "You don't have permission to delete this item. Only administrators can perform delete operations.",
      variant: "destructive",
    });
    return;
  }
  
  if (error.message.includes("Authentication required")) {
    toast({
      title: "Authentication Required",
      description: "Please log in again to perform this action.",
      variant: "destructive",
    });
    return;
  }
  
  // Generic error handling
  toast({
    title: "Error",
    description: error.message || "An unexpected error occurred while deleting the item.",
    variant: "destructive",
  });
}

// Enhanced error handling for general API operations
export function handleApiError(error: any, operation: string = "operation") {
  console.error(`${operation} error:`, error);
  
  if (error.message.includes("Access denied") || 
      error.message.includes("Admin role required") ||
      error.message.includes("You don't have permission")) {
    toast({
      title: "Access Denied",
      description: `You don't have permission to perform this ${operation}.`,
      variant: "destructive",
    });
    return;
  }
  
  if (error.message.includes("Authentication required")) {
    toast({
      title: "Authentication Required",
      description: "Please log in again to perform this action.",
      variant: "destructive",
    });
    return;
  }
  
  // Generic error handling
  toast({
    title: "Error",
    description: error.message || `An unexpected error occurred during ${operation}.`,
    variant: "destructive",
  });
}