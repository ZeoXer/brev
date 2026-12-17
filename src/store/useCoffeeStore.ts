import { useCallback, useEffect, useState } from 'react';
import {
  AppSettings,
  BrewLog,
  CoffeeBean,
  CoffeeStoreData,
  EquipmentItem,
  RecipeTemplate,
} from '../types/coffee';
import { SEED_DATA } from '../data/seedData';

const STORAGE_KEY = 'brev_coffee_store_v1';

function normalizeSettings(partial?: Partial<AppSettings>): AppSettings {
  return {
    aiMode: partial?.aiMode ?? 'local-bridge',
    localAiProvider: partial?.localAiProvider ?? 'claude',
    localBridgeUrl: partial?.localBridgeUrl ?? 'http://127.0.0.1:47821',
    geminiApiKey: partial?.geminiApiKey ?? '',
    geminiModel: partial?.geminiModel ?? 'gemini-2.5-flash',
  };
}

function loadLocalCache(): CoffeeStoreData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_DATA;
    const parsed = JSON.parse(raw) as CoffeeStoreData;
    if (!parsed || !Array.isArray(parsed.beans) || !Array.isArray(parsed.brews)) {
      return SEED_DATA;
    }
    return {
      version: parsed.version ?? 1,
      beans: parsed.beans,
      brews: parsed.brews,
      templates: parsed.templates ?? SEED_DATA.templates,
      equipment: parsed.equipment ?? SEED_DATA.equipment,
      settings: normalizeSettings(parsed.settings),
    };
  } catch {
    return SEED_DATA;
  }
}

async function apiRequest<T>(url: string, init?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      ...init,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export function useCoffeeStore() {
  const [data, setData] = useState<CoffeeStoreData>(loadLocalCache);
  const [storageMode, setStorageMode] = useState<'postgres' | 'local'>('local');

  // Initial sync from PostgreSQL backend
  useEffect(() => {
    let active = true;
    apiRequest<CoffeeStoreData>('/api/state').then((remote) => {
      if (!active || !remote) return;
      setData({
        version: remote.version ?? 1,
        beans: remote.beans ?? [],
        brews: remote.brews ?? [],
        templates: remote.templates ?? SEED_DATA.templates,
        equipment: remote.equipment ?? SEED_DATA.equipment,
        settings: normalizeSettings(remote.settings),
      });
      setStorageMode('postgres');
    });
    return () => {
      active = false;
    };
  }, []);

  // Keep localStorage mirrored as an offline cache
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore storage quota errors
    }
  }, [data]);

  const addBean = useCallback((bean: Omit<CoffeeBean, 'id' | 'createdAt'>) => {
    const newBean: CoffeeBean = {
      ...bean,
      id: `bean-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({ ...prev, beans: [newBean, ...prev.beans] }));
    void apiRequest<CoffeeBean>('/api/beans', {
      method: 'POST',
      body: JSON.stringify(newBean),
    });
    return newBean;
  }, []);

  const updateBean = useCallback((id: string, patch: Partial<CoffeeBean>) => {
    setData((prev) => ({
      ...prev,
      beans: prev.beans.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
    void apiRequest<CoffeeBean>(`/api/beans/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  }, []);

  const deleteBean = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      beans: prev.beans.filter((b) => b.id !== id),
      brews: prev.brews.filter((br) => br.beanId !== id),
    }));
    void apiRequest(`/api/beans/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }, []);

  const addBrew = useCallback((brew: Omit<BrewLog, 'id'>, deductBeanWeight = true) => {
    const newBrew: BrewLog = {
      ...brew,
      id: `brew-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setData((prev) => {
      const updatedBeans = deductBeanWeight
        ? prev.beans.map((b) => {
            if (b.id !== brew.beanId) return b;
            const nextRemaining = Math.max(
              0,
              Number((b.remainingGrams - brew.coffeeGrams).toFixed(1))
            );
            return {
              ...b,
              remainingGrams: nextRemaining,
              archived: nextRemaining === 0 ? true : b.archived,
            };
          })
        : prev.beans;

      return {
        ...prev,
        beans: updatedBeans,
        brews: [newBrew, ...prev.brews],
      };
    });

    void apiRequest('/api/brews', {
      method: 'POST',
      body: JSON.stringify({ ...newBrew, deductBeanWeight }),
    });
    return newBrew;
  }, []);

  const deleteBrew = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      brews: prev.brews.filter((b) => b.id !== id),
    }));
    void apiRequest(`/api/brews/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }, []);

  const addTemplate = useCallback((tpl: Omit<RecipeTemplate, 'id'>) => {
    const newTpl: RecipeTemplate = {
      ...tpl,
      id: `tpl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setData((prev) => ({ ...prev, templates: [newTpl, ...prev.templates] }));
    void apiRequest('/api/templates', {
      method: 'POST',
      body: JSON.stringify(newTpl),
    });
    return newTpl;
  }, []);

  const updateTemplate = useCallback(
    (id: string, patch: Partial<Omit<RecipeTemplate, 'id'>>) => {
      setData((prev) => ({
        ...prev,
        templates: prev.templates.map((t) =>
          t.id === id ? { ...t, ...patch } : t
        ),
      }));
      void apiRequest(`/api/templates/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
    },
    []
  );

  const deleteTemplate = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      templates: prev.templates.filter((t) => t.id !== id),
    }));
    void apiRequest(`/api/templates/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }, []);

  const addEquipment = useCallback((item: Omit<EquipmentItem, 'id'>) => {
    const newItem: EquipmentItem = {
      ...item,
      id: `eq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setData((prev) => ({ ...prev, equipment: [...prev.equipment, newItem] }));
    void apiRequest('/api/equipment', {
      method: 'POST',
      body: JSON.stringify(newItem),
    });
    return newItem;
  }, []);

  const deleteEquipment = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      equipment: prev.equipment.filter((e) => e.id !== id),
    }));
    void apiRequest(`/api/equipment/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
    void apiRequest('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  }, []);

  const exportJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `brev-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [data]);

  const importJson = useCallback((rawJson: string): boolean => {
    try {
      const parsed = JSON.parse(rawJson) as CoffeeStoreData;
      if (!Array.isArray(parsed.beans) || !Array.isArray(parsed.brews)) {
        return false;
      }
      const nextState: CoffeeStoreData = {
        version: 1,
        beans: parsed.beans,
        brews: parsed.brews,
        templates: parsed.templates ?? SEED_DATA.templates,
        equipment: parsed.equipment ?? SEED_DATA.equipment,
        settings: normalizeSettings(parsed.settings),
      };
      setData(nextState);
      void apiRequest('/api/import', {
        method: 'POST',
        body: JSON.stringify(nextState),
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetToEmpty = useCallback(() => {
    setData((prev) => ({
      ...prev,
      beans: [],
      brews: [],
    }));
    void apiRequest('/api/reset/empty', { method: 'POST' });
  }, []);

  const resetToSeed = useCallback(() => {
    setData((prev) => ({
      ...SEED_DATA,
      settings: prev.settings,
    }));
    void apiRequest('/api/reset/seed', { method: 'POST' });
  }, []);

  return {
    data,
    storageMode,
    addBean,
    updateBean,
    deleteBean,
    addBrew,
    deleteBrew,
    addTemplate,
    updateTemplate,
    deleteTemplate,
    addEquipment,
    deleteEquipment,
    updateSettings,
    exportJson,
    importJson,
    resetToEmpty,
    resetToSeed,
  };
}
