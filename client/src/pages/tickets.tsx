import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import TicketModal from "@/components/modals/ticket-modal";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Search, Plus, Edit, Trash2, ExternalLink, Calendar, User } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function Tickets() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
  const [editingTicket, setEditingTicket] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ["/api/agent-tickets"],
  });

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

  const filteredTickets = tickets.filter((ticket: any) => {
    if (!searchTerm) return true;
    
    const searchLower = searchTerm.toLowerCase();
    const ticketNumber = ticket.ticketNumber || '';
    const deviceModel = ticket.device?.model || '';
    const customerName = ticket.device?.customer?.name || '';
    
    return ticketNumber.toLowerCase().includes(searchLower) ||
           deviceModel.toLowerCase().includes(searchLower) ||
           customerName.toLowerCase().includes(searchLower);
  });

  const handleEditTicket = (ticket: any) => {
    setEditingTicket(ticket);
    setIsTicketModalOpen(true);
  };

  const handleDeleteTicket = (id: number) => {
    if (confirm("Are you sure you want to delete this ticket?")) {
      deleteTicketMutation.mutate(id);
    }
  };

  const handleModalClose = () => {
    setIsTicketModalOpen(false);
    setEditingTicket(null);
  };

  const getStatusColor = (ticket: any) => {
    if (ticket.responseDate) {
      return "bg-green-100 text-green-800";
    }
    const sentDate = new Date(ticket.sentDate);
    const daysSince = Math.floor((Date.now() - sentDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysSince > 7) {
      return "bg-red-100 text-red-800";
    } else if (daysSince > 3) {
      return "bg-yellow-100 text-yellow-800";
    }
    return "bg-blue-100 text-blue-800";
  };

  const getStatusText = (ticket: any) => {
    if (ticket.responseDate) {
      return "Responded";
    }
    const sentDate = new Date(ticket.sentDate);
    const daysSince = Math.floor((Date.now() - sentDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysSince > 7) {
      return "Overdue";
    } else if (daysSince > 3) {
      return "Pending";
    }
    return "Sent";
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Agent Tickets</h1>
          <p className="text-gray-500">Agent tickets and external communications</p>
        </div>
        <Button
          onClick={() => setIsTicketModalOpen(true)}
          className="bg-primary hover:bg-primary-hover"
        >
          <Plus className="w-4 h-4 mr-2" />
          Create Ticket
        </Button>
      </div>

      {/* Search */}
      <Card>
        <CardHeader>
          <CardTitle>Search Tickets</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Search tickets by number, device, or customer..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Tickets Table */}
      <Card>
        <CardHeader>
          <CardTitle>Agent Tickets</CardTitle>
          <CardDescription>
            {filteredTickets.length} ticket{filteredTickets.length !== 1 ? 's' : ''} found
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-gray-500">Loading tickets...</div>
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">No tickets found matching your criteria.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Ticket Number
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Device
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Customer
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Sent Date
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Response Date
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Created By
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredTickets.map((ticket: any) => (
                    <tr key={ticket.id} className="hover:bg-gray-50">
                      <td className="py-4 px-4">
                        <div className="flex items-center">
                          <ExternalLink className="w-4 h-4 text-blue-600 mr-2" />
                          <span className="text-sm font-medium text-gray-900">
                            {ticket.ticketNumber}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div>
                          <p className="text-sm text-gray-900">
                            {ticket.device?.model || 'Unknown Device'}
                          </p>
                          <p className="text-xs text-gray-500">
                            SN: {ticket.device?.serialNumber || 'N/A'}
                          </p>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div>
                          <p className="text-sm text-gray-900">
                            {ticket.device?.customer?.name || 'Unknown Customer'}
                          </p>
                          <p className="text-xs text-gray-500">
                            {ticket.device?.customer?.email || 'No email'}
                          </p>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <Badge className={getStatusColor(ticket)}>
                          {getStatusText(ticket)}
                        </Badge>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center text-sm text-gray-900">
                          <Calendar className="w-4 h-4 mr-1" />
                          {new Date(ticket.sentDate).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span className="text-sm text-gray-900">
                          {ticket.responseDate ? 
                            new Date(ticket.responseDate).toLocaleDateString() : 
                            'No response'
                          }
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center text-sm text-gray-900">
                          <User className="w-4 h-4 mr-1" />
                          {ticket.createdBy?.firstName || 'Unknown'}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditTicket(ticket)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteTicket(ticket.id)}
                            disabled={deleteTicketMutation.isPending}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
