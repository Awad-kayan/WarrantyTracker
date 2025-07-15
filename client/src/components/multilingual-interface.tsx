import React, { useState, useEffect, createContext, useContext } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Languages, 
  Globe, 
  Check,
  Settings,
  User,
  Save
} from "lucide-react";

interface Language {
  code: string;
  name: string;
  nativeName: string;
  flag: string;
  rtl: boolean;
}

interface TranslationContextType {
  language: string;
  setLanguage: (lang: string) => void;
  t: (key: string) => string;
  isRTL: boolean;
}

const TranslationContext = createContext<TranslationContextType | undefined>(undefined);

export const useTranslation = () => {
  const context = useContext(TranslationContext);
  if (!context) {
    throw new Error('useTranslation must be used within a TranslationProvider');
  }
  return context;
};

const supportedLanguages: Language[] = [
  {
    code: 'ar',
    name: 'Arabic',
    nativeName: 'Arabic',
    flag: '🇸🇦',
    rtl: true
  },
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    flag: '🇺🇸',
    rtl: false
  },
  {
    code: 'es',
    name: 'Spanish',
    nativeName: 'Español',
    flag: '🇪🇸',
    rtl: false
  },
  {
    code: 'fr',
    name: 'French',
    nativeName: 'Français',
    flag: '🇫🇷',
    rtl: false
  },
  {
    code: 'de',
    name: 'German',
    nativeName: 'Deutsch',
    flag: '🇩🇪',
    rtl: false
  },
  {
    code: 'zh',
    name: 'Chinese',
    nativeName: '中文',
    flag: '🇨🇳',
    rtl: false
  }
];

const translations: { [key: string]: { [key: string]: string } } = {
  ar: {
    'dashboard': 'لوحة التحكم',
    'devices': 'الأجهزة',
    'customers': 'العملاء',
    'reports': 'التقارير',
    'settings': 'الإعدادات',
    'device_management': 'إدارة الأجهزة',
    'customer_management': 'إدارة العملاء',
    'device_details': 'تفاصيل الجهاز',
    'add_device': 'إضافة جهاز',
    'edit_device': 'تعديل الجهاز',
    'delete_device': 'حذف الجهاز',
    'status': 'الحالة',
    'model': 'الموديل',
    'serial_number': 'الرقم التسلسلي',
    'customer_name': 'اسم العميل',
    'received_date': 'تاريخ الاستلام',
    'warranty_status': 'حالة الضمان',
    'issue_description': 'وصف المشكلة',
    'under_review': 'Under Review',
    'repair_in_progress': 'Repair In Progress',
    'repaired_ready': 'Repaired - Ready',
    'sent_to_agent': 'Sent to Agent',
    'awaiting_replacement': 'Awaiting Replacement',
    'replaced_ready': 'Replaced - Ready',
    'delivered_to_customer': 'Delivered to Customer',
    'under_warranty': 'تحت الضمان',
    'out_of_warranty': 'خارج الضمان',
    'save': 'حفظ',
    'cancel': 'إلغاء',
    'delete': 'حذف',
    'edit': 'تعديل',
    'view': 'عرض',
    'search': 'بحث',
    'filter': 'فلتر',
    'export': 'تصدير',
    'import': 'استيراد',
    'loading': 'جاري التحميل...',
    'no_data': 'لا توجد بيانات',
    'success': 'نجح',
    'error': 'خطأ',
    'warning': 'تحذير',
    'info': 'معلومات',
    'confirm': 'تأكيد',
    'language_settings': 'إعدادات اللغة',
    'select_language': 'اختر اللغة',
    'current_language': 'اللغة الحالية',
    'change_language': 'تغيير اللغة',
    'language_changed': 'تم تغيير اللغة بنجاح'
  },
  en: {
    'dashboard': 'Dashboard',
    'devices': 'Devices',
    'customers': 'Customers',
    'reports': 'Reports',
    'settings': 'Settings',
    'device_management': 'Device Management',
    'customer_management': 'Customer Management',
    'device_details': 'Device Details',
    'add_device': 'Add Device',
    'edit_device': 'Edit Device',
    'delete_device': 'Delete Device',
    'status': 'Status',
    'model': 'Model',
    'serial_number': 'Serial Number',
    'customer_name': 'Customer Name',
    'received_date': 'Received Date',
    'warranty_status': 'Warranty Status',
    'issue_description': 'Issue Description',
    'under_review': 'Under Review',
    'repair_in_progress': 'Repair in Progress',
    'repaired_ready': 'Repaired - Ready',
    'sent_to_agent': 'Sent to Agent',
    'awaiting_replacement': 'Awaiting Replacement',
    'replaced_ready': 'Replaced - Ready',
    'delivered_to_customer': 'Delivered to Customer',
    'under_warranty': 'Under Warranty',
    'out_of_warranty': 'Out of Warranty',
    'save': 'Save',
    'cancel': 'Cancel',
    'delete': 'Delete',
    'edit': 'Edit',
    'view': 'View',
    'search': 'Search',
    'filter': 'Filter',
    'export': 'Export',
    'import': 'Import',
    'loading': 'Loading...',
    'no_data': 'No Data',
    'success': 'Success',
    'error': 'Error',
    'warning': 'Warning',
    'info': 'Info',
    'confirm': 'Confirm',
    'language_settings': 'Language Settings',
    'select_language': 'Select Language',
    'current_language': 'Current Language',
    'change_language': 'Change Language',
    'language_changed': 'Language changed successfully'
  },
  es: {
    'dashboard': 'Panel de Control',
    'devices': 'Dispositivos',
    'customers': 'Clientes',
    'reports': 'Reportes',
    'settings': 'Configuración',
    'device_management': 'Gestión de Dispositivos',
    'customer_management': 'Gestión de Clientes',
    'device_details': 'Detalles del Dispositivo',
    'add_device': 'Agregar Dispositivo',
    'edit_device': 'Editar Dispositivo',
    'delete_device': 'Eliminar Dispositivo',
    'status': 'Estado',
    'model': 'Modelo',
    'serial_number': 'Número de Serie',
    'customer_name': 'Nombre del Cliente',
    'received_date': 'Fecha de Recepción',
    'warranty_status': 'Estado de Garantía',
    'issue_description': 'Descripción del Problema',
    'under_review': 'En Revisión',
    'repair_in_progress': 'Reparación en Progreso',
    'repaired_ready': 'Reparado - Listo',
    'sent_to_agent': 'Enviado al Agente',
    'awaiting_replacement': 'Esperando Reemplazo',
    'replaced_ready': 'Reemplazado - Listo',
    'delivered_to_customer': 'Entregado al Cliente',
    'under_warranty': 'Bajo Garantía',
    'out_of_warranty': 'Fuera de Garantía',
    'save': 'Guardar',
    'cancel': 'Cancelar',
    'delete': 'Eliminar',
    'edit': 'Editar',
    'view': 'Ver',
    'search': 'Buscar',
    'filter': 'Filtrar',
    'export': 'Exportar',
    'import': 'Importar',
    'loading': 'Cargando...',
    'no_data': 'Sin Datos',
    'success': 'Éxito',
    'error': 'Error',
    'warning': 'Advertencia',
    'info': 'Información',
    'confirm': 'Confirmar',
    'language_settings': 'Configuración de Idioma',
    'select_language': 'Seleccionar Idioma',
    'current_language': 'Idioma Actual',
    'change_language': 'Cambiar Idioma',
    'language_changed': 'Idioma cambiado exitosamente'
  },
  fr: {
    'dashboard': 'Tableau de Bord',
    'devices': 'Appareils',
    'customers': 'Clients',
    'reports': 'Rapports',
    'settings': 'Paramètres',
    'device_management': 'Gestion des Appareils',
    'customer_management': 'Gestion des Clients',
    'device_details': 'Détails de l\'Appareil',
    'add_device': 'Ajouter un Appareil',
    'edit_device': 'Modifier l\'Appareil',
    'delete_device': 'Supprimer l\'Appareil',
    'status': 'État',
    'model': 'Modèle',
    'serial_number': 'Numéro de Série',
    'customer_name': 'Nom du Client',
    'received_date': 'Date de Réception',
    'warranty_status': 'État de la Garantie',
    'issue_description': 'Description du Problème',
    'under_review': 'En Révision',
    'repair_in_progress': 'Réparation en Cours',
    'repaired_ready': 'Réparé - Prêt',
    'sent_to_agent': 'Envoyé à l\'Agent',
    'awaiting_replacement': 'En Attente de Remplacement',
    'replaced_ready': 'Remplacé - Prêt',
    'delivered_to_customer': 'Livré au Client',
    'under_warranty': 'Sous Garantie',
    'out_of_warranty': 'Hors Garantie',
    'save': 'Enregistrer',
    'cancel': 'Annuler',
    'delete': 'Supprimer',
    'edit': 'Modifier',
    'view': 'Voir',
    'search': 'Rechercher',
    'filter': 'Filtrer',
    'export': 'Exporter',
    'import': 'Importer',
    'loading': 'Chargement...',
    'no_data': 'Aucune Donnée',
    'success': 'Succès',
    'error': 'Erreur',
    'warning': 'Avertissement',
    'info': 'Information',
    'confirm': 'Confirmer',
    'language_settings': 'Paramètres de Langue',
    'select_language': 'Sélectionner la Langue',
    'current_language': 'Langue Actuelle',
    'change_language': 'Changer de Langue',
    'language_changed': 'Langue changée avec succès'
  },
  de: {
    'dashboard': 'Dashboard',
    'devices': 'Geräte',
    'customers': 'Kunden',
    'reports': 'Berichte',
    'settings': 'Einstellungen',
    'device_management': 'Geräteverwaltung',
    'customer_management': 'Kundenverwaltung',
    'device_details': 'Gerätedetails',
    'add_device': 'Gerät hinzufügen',
    'edit_device': 'Gerät bearbeiten',
    'delete_device': 'Gerät löschen',
    'status': 'Status',
    'model': 'Modell',
    'serial_number': 'Seriennummer',
    'customer_name': 'Kundenname',
    'received_date': 'Empfangsdatum',
    'warranty_status': 'Garantiestatus',
    'issue_description': 'Problembeschreibung',
    'under_review': 'In Bearbeitung',
    'repair_in_progress': 'Reparatur läuft',
    'repaired_ready': 'Repariert - Bereit',
    'sent_to_agent': 'An Agent gesendet',
    'awaiting_replacement': 'Wartet auf Ersatz',
    'replaced_ready': 'Ersetzt - Bereit',
    'delivered_to_customer': 'An Kunden geliefert',
    'under_warranty': 'Unter Garantie',
    'out_of_warranty': 'Außerhalb der Garantie',
    'save': 'Speichern',
    'cancel': 'Abbrechen',
    'delete': 'Löschen',
    'edit': 'Bearbeiten',
    'view': 'Ansehen',
    'search': 'Suchen',
    'filter': 'Filtern',
    'export': 'Exportieren',
    'import': 'Importieren',
    'loading': 'Laden...',
    'no_data': 'Keine Daten',
    'success': 'Erfolg',
    'error': 'Fehler',
    'warning': 'Warnung',
    'info': 'Information',
    'confirm': 'Bestätigen',
    'language_settings': 'Spracheinstellungen',
    'select_language': 'Sprache auswählen',
    'current_language': 'Aktuelle Sprache',
    'change_language': 'Sprache ändern',
    'language_changed': 'Sprache erfolgreich geändert'
  },
  zh: {
    'dashboard': '仪表板',
    'devices': '设备',
    'customers': '客户',
    'reports': '报告',
    'settings': '设置',
    'device_management': '设备管理',
    'customer_management': '客户管理',
    'device_details': '设备详情',
    'add_device': '添加设备',
    'edit_device': '编辑设备',
    'delete_device': '删除设备',
    'status': '状态',
    'model': '型号',
    'serial_number': '序列号',
    'customer_name': '客户姓名',
    'received_date': '接收日期',
    'warranty_status': '保修状态',
    'issue_description': '问题描述',
    'under_review': '审核中',
    'repair_in_progress': '维修中',
    'repaired_ready': '已修复 - 准备就绪',
    'sent_to_agent': '发送给代理',
    'awaiting_replacement': '等待更换',
    'replaced_ready': '已更换 - 准备就绪',
    'delivered_to_customer': '已交付给客户',
    'under_warranty': '在保修期内',
    'out_of_warranty': '保修期外',
    'save': '保存',
    'cancel': '取消',
    'delete': '删除',
    'edit': '编辑',
    'view': '查看',
    'search': '搜索',
    'filter': '过滤',
    'export': '导出',
    'import': '导入',
    'loading': '加载中...',
    'no_data': '无数据',
    'success': '成功',
    'error': '错误',
    'warning': '警告',
    'info': '信息',
    'confirm': '确认',
    'language_settings': '语言设置',
    'select_language': '选择语言',
    'current_language': '当前语言',
    'change_language': '更改语言',
    'language_changed': '语言更改成功'
  }
};

export function TranslationProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<string>(() => {
    const saved = localStorage.getItem('preferred-language');
    return saved || 'ar';
  });

  const t = (key: string): string => {
    return translations[language]?.[key] || key;
  };

  const currentLanguage = supportedLanguages.find(lang => lang.code === language);
  const isRTL = currentLanguage?.rtl || false;

  const changeLanguage = (newLanguage: string) => {
    setLanguage(newLanguage);
    localStorage.setItem('preferred-language', newLanguage);
    
    // Update document direction
    const newLang = supportedLanguages.find(lang => lang.code === newLanguage);
    if (newLang) {
      document.dir = newLang.rtl ? 'rtl' : 'ltr';
      document.documentElement.lang = newLanguage;
    }
  };

  useEffect(() => {
    // Set initial document direction
    const lang = supportedLanguages.find(lang => lang.code === language);
    if (lang) {
      document.dir = lang.rtl ? 'rtl' : 'ltr';
      document.documentElement.lang = language;
    }
  }, [language]);

  return (
    <TranslationContext.Provider value={{
      language,
      setLanguage: changeLanguage,
      t,
      isRTL
    }}>
      {children}
    </TranslationContext.Provider>
  );
}

interface LanguageSelectorProps {
  className?: string;
}

export function LanguageSelector({ className }: LanguageSelectorProps) {
  const { language, setLanguage, t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  const currentLanguage = supportedLanguages.find(lang => lang.code === language);

  return (
    <div className={`relative ${className}`}>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2"
      >
        <Globe className="w-4 h-4" />
        <span>{currentLanguage?.flag}</span>
        <span className="hidden sm:inline">{currentLanguage?.nativeName}</span>
      </Button>

      {isOpen && (
        <div className="absolute top-full mt-2 right-0 w-64 bg-white border rounded-lg shadow-lg z-50">
          <div className="p-3 border-b">
            <h3 className="font-semibold text-gray-900">{t('language_settings')}</h3>
          </div>
          <div className="p-2">
            {supportedLanguages.map(lang => (
              <button
                key={lang.code}
                onClick={() => {
                  setLanguage(lang.code);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between p-2 rounded-md hover:bg-gray-100 ${
                  language === lang.code ? 'bg-blue-50 text-blue-600' : 'text-gray-700'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <span className="text-lg">{lang.flag}</span>
                  <div className="text-left">
                    <div className="font-medium">{lang.nativeName}</div>
                    <div className="text-sm text-gray-500">{lang.name}</div>
                  </div>
                </div>
                {language === lang.code && (
                  <Check className="w-4 h-4 text-blue-600" />
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function LanguageSettings() {
  const { language, setLanguage, t } = useTranslation();
  const currentLanguage = supportedLanguages.find(lang => lang.code === language);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Languages className="w-5 h-5 mr-2" />
          {t('language_settings')}
        </CardTitle>
        <CardDescription>
          {t('select_language')}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center space-x-3">
            <span className="text-2xl">{currentLanguage?.flag}</span>
            <div>
              <div className="font-medium">{currentLanguage?.nativeName}</div>
              <div className="text-sm text-gray-500">{t('current_language')}</div>
            </div>
          </div>
          <Badge variant="secondary">{t('current_language')}</Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {supportedLanguages.map(lang => (
            <button
              key={lang.code}
              onClick={() => setLanguage(lang.code)}
              className={`p-3 border rounded-lg text-left hover:bg-gray-50 transition-colors ${
                language === lang.code 
                  ? 'border-blue-500 bg-blue-50' 
                  : 'border-gray-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <span className="text-xl">{lang.flag}</span>
                  <div>
                    <div className="font-medium">{lang.nativeName}</div>
                    <div className="text-sm text-gray-500">{lang.name}</div>
                  </div>
                </div>
                {language === lang.code && (
                  <Check className="w-5 h-5 text-blue-600" />
                )}
              </div>
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}