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

// Helper functions for safe data handling
const safeArray = (arr: any): any[] => Array.isArray(arr) ? arr : [];
const safeString = (str: any): string => typeof str === 'string' ? str : '';
const safeNumber = (num: any): number => typeof num === 'number' ? num : 0;

export default function TicketsNew() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
  const [editingTicket, setEditingTicket] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: tickets = [], isLoading, error } = useQuery({
    queryKey: ["/api/agent-tickets"],
  });

  const deleteTicketMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/agent-tickets/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/agent-tickets"] });
      toast({
        title: "نجح",
        description: "تم حذف التذكرة بنجاح",
      });
    },
    onError: () => {
      toast({
        title: "خطأ",
        description: "فشل في حذف التذكرة",
        variant: "destructive",
      });
    },
  });

  const filteredTickets = safeArray(tickets).filter((ticket: any) => {
    if (!searchTerm) return true;
    
    const searchLower = searchTerm.toLowerCase();
    const ticketNumber = safeString(ticket.ticketNumber);
    const deviceModel = safeString(ticket.device?.model || '');
    const customerName = safeString(ticket.device?.customer?.name || '');
    
    return ticketNumber.toLowerCase().includes(searchLower) ||
           deviceModel.toLowerCase().includes(searchLower) ||
           customerName.toLowerCase().includes(searchLower);
  });

  const handleEditTicket = (ticket: any) => {
    setEditingTicket(ticket);
    setIsTicketModalOpen(true);
  };

  const handleDeleteTicket = (id: number) => {
    if (confirm("هل أنت متأكد من حذف هذه التذكرة؟")) {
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
    } else {
      return "bg-blue-100 text-blue-800";
    }
  };

  const getStatusText = (ticket: any) => {
    if (ticket.responseDate) {
      return "تم الرد";
    }
    const sentDate = new Date(ticket.sentDate);
    const daysSince = Math.floor((Date.now() - sentDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysSince > 7) {
      return "متأخر";
    } else if (daysSince > 3) {
      return "قيد المتابعة";
    } else {
      return "مرسل";
    }
  };

  if (error) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="text-red-500 mb-2">خطأ في تحميل البيانات</div>
          <p className="text-gray-600">حدث خطأ أثناء تحميل قائمة التذاكر</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">تذاكر الوكيل</h1>
          <p className="text-gray-500">إدارة ومتابعة تذاكر الوكيل</p>
        </div>
        <Button onClick={() => setIsTicketModalOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          إنشاء تذكرة جديدة
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>البحث والفلترة</CardTitle>
          <CardDescription>ابحث عن التذاكر حسب الرقم أو الموديل أو العميل</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              placeholder="بحث في التذاكر..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>قائمة التذاكر</CardTitle>
          <CardDescription>
            إجمالي التذاكر: {filteredTickets.length}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-gray-500 mb-2">لا توجد تذاكر</div>
              <p className="text-gray-400">لم يتم العثور على تذاكر تطابق معايير البحث</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredTickets.map((ticket: any) => {
                const ticketData = {
                  id: safeNumber(ticket.id),
                  ticketNumber: safeString(ticket.ticketNumber),
                  deviceModel: safeString(ticket.device?.model || 'غير محدد'),
                  customerName: safeString(ticket.device?.customer?.name || 'غير محدد'),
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
                        <div className="font-medium">تذكرة #{ticketData.ticketNumber}</div>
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
                      <Badge className={getStatusColor(ticket)}>
                        {getStatusText(ticket)}
                      </Badge>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => handleEditTicket(ticket)}
                      >
                        <Edit className="w-4 h-4 mr-1" />
                        تعديل
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => handleDeleteTicket(ticketData.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4 mr-1" />
                        حذف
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
        isOpen={isTicketModalOpen}
        onClose={handleModalClose}
        ticket={editingTicket}
      />
    </div>
  );
}