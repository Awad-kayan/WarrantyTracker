import { createContext, useContext, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

interface ThemeContextType {
  applyTheme: (settings: any) => void;
  resetTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

const hexToHsl = (hex: string) => {
  const r = parseInt(hex.substr(1, 2), 16) / 255;
  const g = parseInt(hex.substr(3, 2), 16) / 255;
  const b = parseInt(hex.substr(5, 2), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;

  if (max === min) {
    h = s = 0; // achromatic
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }

  return `${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%`;
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themeApplied, setThemeApplied] = useState(false);
  
  const { data: settings } = useQuery({
    queryKey: ["/api/admin/system-settings"],
    retry: false,
  });

  const applyTheme = (settings: any) => {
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

  const resetTheme = () => {
    const root = document.documentElement;
    root.style.removeProperty('--primary');
    root.style.removeProperty('--primary-blue');
    root.style.removeProperty('--primary-hover');
    root.style.removeProperty('--accent');
    root.classList.remove('dark');
  };

  // Apply theme when settings are loaded
  useEffect(() => {
    if (settings && !themeApplied) {
      applyTheme(settings);
      setThemeApplied(true);
    }
  }, [settings, themeApplied]);

  return (
    <ThemeContext.Provider value={{ applyTheme, resetTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};