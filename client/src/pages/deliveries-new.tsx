import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import DeliveryModal from "@/components/modals/delivery-modal";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Search, Plus, Edit, Trash2, Truck, Calendar, User, CheckCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

// Helper functions for safe data handling
const safeArray = (arr: any): any[] => Array.isArray(arr) ? arr : [];
const safeString = (str: any): string => typeof str === 'string' ? str : '';
const safeNumber = (num: any): number => typeof num === 'number' ? num : 0;

export default function DeliveriesNew() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isDeliveryModalOpen, setIsDeliveryModalOpen] = useState(false);
  const [editingDelivery, setEditingDelivery] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: deliveries = [], isLoading, error } = useQuery({
    queryKey: ["/api/deliveries"],
  });

  const deleteDeliveryMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/deliveries/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/deliveries"] });
      toast({
        title: "نجح",
        description: "تم حذف سجل التسليم بنجاح",
      });
    },
    onError: () => {
      toast({
        title: "خطأ",
        description: "فشل في حذف سجل التسليم",
        variant: "destructive",
      });
    },
  });

  const filteredDeliveries = safeArray(deliveries).filter((delivery: any) => {
    if (!searchTerm) return true;
    
    const searchLower = searchTerm.toLowerCase();
    const deviceModel = safeString(delivery.device?.model || '');
    const customerName = safeString(delivery.device?.customer?.name || '');
    const deliveredBy = safeString(delivery.deliveredBy || '');
    
    return deviceModel.toLowerCase().includes(searchLower) ||
           customerName.toLowerCase().includes(searchLower) ||
           deliveredBy.toLowerCase().includes(searchLower);
  });

  const handleEditDelivery = (delivery: any) => {
    setEditingDelivery(delivery);
    setIsDeliveryModalOpen(true);
  };

  const handleDeleteDelivery = (id: number) => {
    if (confirm("هل أنت متأكد من حذف سجل التسليم؟")) {
      deleteDeliveryMutation.mutate(id);
    }
  };

  const handleModalClose = () => {
    setIsDeliveryModalOpen(false);
    setEditingDelivery(null);
  };

  if (error) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="text-red-500 mb-2">خطأ في تحميل البيانات</div>
          <p className="text-gray-600">حدث خطأ أثناء تحميل قائمة التسليمات</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">التسليمات</h1>
          <p className="text-gray-500">تتبع التسليمات والتأكيدات</p>
        </div>
        <Button onClick={() => setIsDeliveryModalOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          إضافة تسليم جديد
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>البحث والفلترة</CardTitle>
          <CardDescription>ابحث عن التسليمات حسب الموديل أو العميل أو المُسلم</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              placeholder="بحث في التسليمات..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>قائمة التسليمات</CardTitle>
          <CardDescription>
            إجمالي التسليمات: {filteredDeliveries.length}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : filteredDeliveries.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-gray-500 mb-2">لا توجد تسليمات</div>
              <p className="text-gray-400">لم يتم العثور على تسليمات تطابق معايير البحث</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredDeliveries.map((delivery: any) => {
                const deliveryData = {
                  id: safeNumber(delivery.id),
                  deviceModel: safeString(delivery.device?.model || 'غير محدد'),
                  customerName: safeString(delivery.device?.customer?.name || 'غير محدد'),
                  deliveredBy: safeString(delivery.deliveredBy || 'غير محدد'),
                  deliveryDate: delivery.deliveryDate ? new Date(delivery.deliveryDate) : new Date(),
                  notes: safeString(delivery.notes || ''),
                  signatureData: delivery.signatureData || null,
                };

                return (
                  <div key={deliveryData.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center space-x-4">
                      <div className="flex-shrink-0">
                        <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                          <Truck className="w-5 h-5 text-green-600" />
                        </div>
                      </div>
                      <div>
                        <div className="font-medium">{deliveryData.deviceModel}</div>
                        <div className="text-sm text-gray-600">
                          العميل: {deliveryData.customerName}
                        </div>
                        <div className="text-xs text-gray-500 flex items-center mt-1">
                          <Calendar className="w-3 h-3 mr-1" />
                          {formatDistanceToNow(deliveryData.deliveryDate, { addSuffix: true })}
                        </div>
                        <div className="text-xs text-gray-500 flex items-center">
                          <User className="w-3 h-3 mr-1" />
                          سُلم بواسطة: {deliveryData.deliveredBy}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge className="bg-green-100 text-green-800">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        تم التسليم
                      </Badge>
                      {deliveryData.signatureData && (
                        <Badge variant="outline">
                          موقع
                        </Badge>
                      )}
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => handleEditDelivery(delivery)}
                      >
                        <Edit className="w-4 h-4 mr-1" />
                        تعديل
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => handleDeleteDelivery(deliveryData.id)}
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

      <DeliveryModal
        isOpen={isDeliveryModalOpen}
        onClose={handleModalClose}
        delivery={editingDelivery}
      />
    </div>
  );
}