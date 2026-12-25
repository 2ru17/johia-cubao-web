import React, { createContext, useContext, useEffect, useState } from 'react';
import { defaultSiteSettings } from '../data/defaultSiteSettings';
import { fetchCmsSiteSettings } from '../lib/cms';

const SiteSettingsContext = createContext({
  settings: defaultSiteSettings,
  loading: false,
});

export function SiteSettingsProvider({ children }) {
  const [settings, setSettings] = useState(defaultSiteSettings);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchCmsSiteSettings()
      .then((data) => {
        if (active && data) {
          setSettings(data);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <SiteSettingsContext.Provider value={{ settings, loading }}>
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings() {
  return useContext(SiteSettingsContext);
}
