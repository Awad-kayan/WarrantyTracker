import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import TicketModal from "@/components/modals/ticket-modal";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Search, Plus, Edit, Trash2, ExternalLink, Calendar, User, Filter } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

// Helper functions for safe data handling
const safeArray = (arr: any): any[] => Array.isArray(arr) ? arr : [];
const safeString = (str: any): string => typeof str === 'string' ? str : '';
const safeNumber = (num: any): number => typeof num === 'number' ? num : 0;

export default function TicketsNew() {
  const [location] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const [showOverdueOnly, setShowOverdueOnly] = useState(false);
  const [alertLevelFilter, setAlertLevelFilter] = useState<string>("all");
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
  const [editingTicket, setEditingTicket] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Handle URL parameters for filtering
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const filterParam = urlParams.get('filter');
    
    if (filterParam === 'overdue') {
      setShowOverdueOnly(true);
      setAlertLevelFilter("Overdue");
    } else {
      setShowOverdueOnly(false);
      setAlertLevelFilter("all");
    }
  }, [location]);

  const { data: tickets = [], isLoading, error } = useQuery({
    queryKey: ["/api/agent-tickets"],
  });

  // Helper function to calculate alert level based on ticket age
  const getAlertLevel = (ticket: any) => {
    const status = safeString(ticket.status).toLowerCase();
    if (status !== "open") {
      return "Normal"; // Closed tickets are not urgent
    }
    
    const createdDate = new Date(ticket.createdAt);
    const daysSince = Math.floor((Date.now() - createdDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysSince > 7) {
      return "Overdue";
    } else if (daysSince > 3) {
      return "Warning";
    } else {
      return "Normal";
    }
  };

  const isTicketOverdue = (ticket: any) => {
    return getAlertLevel(ticket) === "Overdue";
  };

  const getAlertLevelBadge = (alertLevel: string) => {
    switch (alertLevel) {
      case "Overdue":
        return <Badge variant="destructive" className="bg-red-100 text-red-800">High Alert</Badge>;
      case "Warning":
        return <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-300">Medium Alert</Badge>;
      case "Normal":
        return <Badge variant="secondary" className="bg-green-100 text-green-800">Low Alert</Badge>;
      default:
        return <Badge variant="secondary">Low Alert</Badge>;
    }
  };

  const deleteTicketMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/agent-tickets/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/agent-tickets"] });
      toast({
        title: "Success",
        description: "Agent ticket deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete agent ticket",
        variant: "destructive",
      });
    },
  });

  const filteredTickets = safeArray(tickets).filter((ticket: any) => {
    // Apply overdue filter first
    if (showOverdueOnly && !isTicketOverdue(ticket)) {
      return false;
    }
    
    // Apply alert level filter
    if (alertLevelFilter !== "all" && getAlertLevel(ticket) !== alertLevelFilter) {
      return false;
    }
    
    // Apply search filter
    if (!searchTerm) return true;
    
    const searchLower = searchTerm.toLowerCase();
    const ticketNumber = safeString(ticket.ticketNumber);
    const deviceModel = safeString(ticket.device?.model || '');
    const customerName = safeString(ticket.device?.customer?.name || '');
    
    return ticketNumber.toLowerCase().includes(searchLower) ||
           deviceModel.toLowerCase().includes(searchLower) ||
           customerName.toLowerCase().includes(searchLower);
  });

  // Calculate overdue tickets count
  const overdueTicketsCount = safeArray(tickets).filter(isTicketOverdue).length;

  const handleEditTicket = (ticket: any) => {
    setEditingTicket(ticket);
    setIsTicketModalOpen(true);
  };

  const handleDeleteTicket = (id: number) => {
    if (confirm("Are you sure you want to delete this agent ticket?")) {
      deleteTicketMutation.mutate(id);
    }
  };

  const handleModalClose = (open: boolean) => {
    setIsTicketModalOpen(open);
    if (!open) {
      setEditingTicket(null);
    }
  };

  const getStatusColor = (ticket: any) => {
    const alertLevel = getAlertLevel(ticket);
    const status = safeString(ticket.status).toLowerCase();
    
    if (status === "closed" || status === "resolved") {
      return "bg-green-100 text-green-800";
    }
    
    switch (alertLevel) {
      case "Overdue":
        return "bg-red-100 text-red-800";
      case "Warning":
        return "bg-yellow-100 text-yellow-800";
      case "Normal":
      default:
        return "bg-blue-100 text-blue-800";
    }
  };

  const getStatusText = (ticket: any) => {
    const alertLevel = getAlertLevel(ticket);
    const status = safeString(ticket.status).toLowerCase();
    
    if (status === "closed" || status === "resolved") {
      return "Resolved";
    }
    
    return alertLevel;
  };



  if (error) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="text-red-500 mb-2">Error loading data</div>
          <p className="text-gray-600">An error occurred while loading the agent tickets</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Agent Tickets</h1>
          <p className="text-gray-500">Manage and track agent tickets</p>
        </div>
        <Button onClick={() => setIsTicketModalOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Create New Ticket
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Total Tickets</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{safeArray(tickets).length}</div>
            <p className="text-sm text-gray-500">All agent tickets</p>
          </CardContent>
        </Card>

        <Card 
          className={`cursor-pointer transition-all ${
            showOverdueOnly ? 'ring-2 ring-red-500 bg-red-50' : 'hover:bg-gray-50'
          }`}
          onClick={() => setShowOverdueOnly(!showOverdueOnly)}
        >
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-red-600">Overdue Tickets</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{overdueTicketsCount}</div>
            <p className="text-sm text-gray-500">
              {showOverdueOnly ? 'Click to show all' : 'Click to filter'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-green-600">Responded</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {safeArray(tickets).filter((ticket: any) => ticket.responseDate).length}
            </div>
            <p className="text-sm text-gray-500">Completed tickets</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Search and Filter</CardTitle>
          <CardDescription>Search tickets by number, model, or customer</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center space-x-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search in tickets..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="flex items-center space-x-2">
                <Filter className="w-4 h-4 text-gray-500" />
                <Select value={alertLevelFilter} onValueChange={setAlertLevelFilter}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Filter by alert level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Levels</SelectItem>
                    <SelectItem value="Overdue">High Alert</SelectItem>
                    <SelectItem value="Warning">Medium Alert</SelectItem>
                    <SelectItem value="Normal">Low Alert</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            {/* Filter Toggle */}
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="overdue-filter"
                checked={showOverdueOnly}
                onChange={(e) => setShowOverdueOnly(e.target.checked)}
                className="h-4 w-4 text-red-600 rounded border-gray-300 focus:ring-red-500"
              />
              <label htmlFor="overdue-filter" className="text-sm font-medium text-gray-700">
                Show only overdue tickets
              </label>
              {showOverdueOnly && (
                <Badge variant="destructive" className="text-xs">
                  {overdueTicketsCount} overdue
                </Badge>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            {showOverdueOnly ? 'Overdue Tickets' : 'Tickets List'}
          </CardTitle>
          <CardDescription>
            {showOverdueOnly ? (
              <span className="text-red-600">
                Showing {filteredTickets.length} overdue tickets (7+ days without response)
              </span>
            ) : (
              `Total tickets: ${filteredTickets.length}`
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-gray-500 mb-2">No tickets found</div>
              <p className="text-gray-400">No tickets match the search criteria</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredTickets.map((ticket: any) => {
                const ticketData = {
                  id: safeNumber(ticket.id),
                  ticketNumber: safeString(ticket.ticketNumber),
                  deviceModel: safeString(ticket.device?.model || 'Not specified'),
                  customerName: safeString(ticket.device?.customer?.name || 'Not specified'),
                  sentDate: ticket.sentDate ? new Date(ticket.sentDate) : new Date(),
                  responseDate: ticket.responseDate ? new Date(ticket.responseDate) : null,
                  notes: safeString(ticket.notes || ''),
                };

                return (
                  <div key={ticketData.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center space-x-4">
                      <div className="flex-shrink-0">
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                          <ExternalLink className="w-5 h-5 text-blue-600" />
                        </div>
                      </div>
                      <div>
                        <div className="font-medium">Ticket #{ticketData.ticketNumber}</div>
                        <div className="text-sm text-gray-600">
                          {ticketData.deviceModel} - {ticketData.customerName}
                        </div>
                        <div className="text-xs text-gray-500 flex items-center mt-1">
                          <Calendar className="w-3 h-3 mr-1" />
                          {formatDistanceToNow(ticketData.sentDate, { addSuffix: true })}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="flex flex-col items-end space-y-1">
                        {getAlertLevelBadge(getAlertLevel(ticket))}
                        <Badge className={getStatusColor(ticket)}>
                          {getStatusText(ticket)}
                        </Badge>
                      </div>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => handleEditTicket(ticket)}
                      >
                        <Edit className="w-4 h-4 mr-1" />
                        Edit
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => handleDeleteTicket(ticketData.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4 mr-1" />
                        Delete
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <TicketModal
        open={isTicketModalOpen}
        onOpenChange={handleModalClose}
        ticket={editingTicket}
      />
    </div>
  );
}