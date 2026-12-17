import React, { useEffect, useState } from 'react';
import { Moon, Plus, Sun } from 'lucide-react';
import { AppTab, CoffeeBean } from './types/coffee';
import { useCoffeeStore } from './store/useCoffeeStore';
import { BeansView } from './components/BeansView';
import { NewBrewView } from './components/NewBrewView';
import { TemplatesAndSettingsView } from './components/TemplatesAndSettingsView';
import { BeanFormModal } from './components/BeanFormModal';
import {
  CoffeeBeanIcon,
  GooseneckKettleIcon,
  SlidersMinimalIcon,
} from './components/NavIcons';

const NAV_ITEMS: {
  id: AppTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'beans', label: '咖啡豆單', icon: CoffeeBeanIcon },
  { id: 'new-brew', label: '開始沖煮', icon: GooseneckKettleIcon },
  { id: 'templates', label: '手法與設定', icon: SlidersMinimalIcon },
];

export function App() {
  const store = useCoffeeStore();
  const [activeTab, setActiveTab] = useState<AppTab>('beans');
  const [preselectedBeanId, setPreselectedBeanId] = useState<string | undefined>(
    undefined
  );
  const [isBeanModalOpen, setIsBeanModalOpen] = useState(false);
  const [editingBean, setEditingBean] = useState<CoffeeBean | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('brev-theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    if (isDark) {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    try {
      localStorage.setItem('brev-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeTab]);

  const openNewBrew = (beanId?: string) => {
    setPreselectedBeanId(beanId);
    setActiveTab('new-brew');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAddBean = () => {
    setEditingBean(null);
    setIsBeanModalOpen(true);
  };

  const openEditBean = (bean: CoffeeBean) => {
    setEditingBean(bean);
    setIsBeanModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-transparent text-[var(--ink)] flex flex-col md:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex md:w-[236px] shrink-0 flex-col justify-between border-r border-[var(--outline)] bg-transparent p-6 min-h-screen sticky top-0 self-start">
        <div className="flex flex-col gap-8">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => setActiveTab('beans')}
            className="inline-flex items-center self-start focus:outline-none cursor-pointer"
            aria-label="brev 首頁"
          >
            <img
              src="/logo.png"
              alt="brev"
              className="h-10 w-auto object-contain select-none"
            />
          </button>

          {/* Navigation */}
          <nav aria-label="主要導覽" className="flex flex-col border-t-2 border-[var(--ink)] pt-3.5 gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 border-l-[3px] text-[15px] transition-colors duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-[var(--surface-low)] border-[var(--accent)] text-[var(--ink)] font-semibold'
                      : 'border-transparent text-[var(--ink-muted)] font-medium hover:text-[var(--ink)] hover:bg-[var(--surface-low)]/60'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 shrink-0 ${
                      isActive ? 'text-[var(--accent)]' : ''
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer: Light/Dark Theme Switch */}
        <div className="flex flex-col gap-3 pt-4 border-t border-[var(--outline)]">
          <div
            role="group"
            aria-label="深淺色模式"
            className="grid grid-cols-2 border border-[var(--outline-strong)] bg-[var(--surface-pure)]"
          >
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`flex items-center justify-center gap-1.5 py-2 text-[13px] font-medium transition-colors cursor-pointer ${
                theme === 'light'
                  ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              <Sun className="w-4 h-4" strokeWidth={1.6} />
              <span>淺色</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`flex items-center justify-center gap-1.5 py-2 text-[13px] font-medium transition-colors cursor-pointer ${
                theme === 'dark'
                  ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              <Moon className="w-4 h-4" strokeWidth={1.6} />
              <span>深色</span>
            </button>
          </div>
          <p className="font-mono-num text-xs text-[var(--ink-muted)] flex items-center gap-2">
            <span
              className={`inline-block w-2 h-2 ${
                store.storageMode === 'postgres'
                  ? 'bg-[var(--success)]'
                  : 'bg-[var(--stone)]'
              }`}
            />
            <span>
              {store.storageMode === 'postgres'
                ? 'PostgreSQL 已連線'
                : '本機快取模式'}
            </span>
          </p>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-30 bg-[var(--surface)]/92 backdrop-blur-xs border-b border-[var(--outline)] px-4 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2.5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setActiveTab('beans')}
          aria-label="brev 首頁"
          className="cursor-pointer"
        >
          <img
            src="/logo.png"
            alt="brev"
            className="h-8 w-auto object-contain select-none"
          />
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label="切換深淺色模式"
            className="w-8 h-8 inline-flex items-center justify-center border border-[var(--outline-strong)] text-[var(--ink)] cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" strokeWidth={1.5} />
            ) : (
              <Moon className="w-4 h-4" strokeWidth={1.5} />
            )}
          </button>

          {activeTab === 'beans' && (
            <button
              type="button"
              onClick={openAddBean}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[var(--primary)] text-[var(--on-primary)] text-sm font-medium cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={1.75} />
              <span>新增</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-w-0 px-4 py-6 md:px-8 md:py-8 pb-28 md:pb-10">
        <div className="max-w-[1040px] mx-auto">
          {activeTab === 'beans' && (
            <BeansView
              beans={store.data.beans}
              brews={store.data.brews}
              onAddBean={openAddBean}
              onEditBean={openEditBean}
              onToggleArchive={(bean) =>
                store.updateBean(bean.id, { archived: !bean.archived })
              }
              onDeleteBean={store.deleteBean}
              onDeleteBrew={store.deleteBrew}
              onBrewBean={(beanId) => openNewBrew(beanId)}
            />
          )}

          {activeTab === 'new-brew' && (
            <NewBrewView
              beans={store.data.beans}
              brews={store.data.brews}
              templates={store.data.templates}
              equipment={store.data.equipment}
              preselectedBeanId={preselectedBeanId}
              onSaveBrew={(brew, deduct) => {
                store.addBrew(brew, deduct);
                setActiveTab('beans');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onSaveTemplate={store.addTemplate}
              onOpenAddBean={openAddBean}
            />
          )}

          {activeTab === 'templates' && (
            <TemplatesAndSettingsView
              templates={store.data.templates}
              equipment={store.data.equipment}
              settings={store.data.settings}
              onAddTemplate={store.addTemplate}
              onUpdateTemplate={store.updateTemplate}
              onDeleteTemplate={store.deleteTemplate}
              onAddEquipment={store.addEquipment}
              onDeleteEquipment={store.deleteEquipment}
              onUpdateSettings={store.updateSettings}
              onExportJson={store.exportJson}
              onImportJson={store.importJson}
              onResetEmpty={store.resetToEmpty}
              onResetSeed={store.resetToSeed}
            />
          )}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="行動版導覽"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--surface)]/95 backdrop-blur-xs border-t border-[var(--outline)] grid grid-cols-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 py-1 transition-colors cursor-pointer ${
                isActive ? 'text-[var(--accent-deep)] font-semibold' : 'text-[var(--ink-muted)]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-xs font-medium leading-none">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Add / Edit Bean Modal */}
      {isBeanModalOpen && (
        <BeanFormModal
          initialBean={editingBean}
          settings={store.data.settings}
          onClose={() => setIsBeanModalOpen(false)}
          onSave={(beanData) => {
            if (editingBean) {
              store.updateBean(editingBean.id, beanData);
            } else {
              const created = store.addBean(beanData);
              setPreselectedBeanId(created.id);
            }
            setIsBeanModalOpen(false);
          }}
        />
      )}
    </div>
  );
}

export default App;
