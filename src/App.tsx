import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { getCategories, getStoreSettings } from "./data/catalog";
import type { Category, StoreSettings } from "./lib/types";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import { AdminLoginPage } from "./pages/AdminLoginPage";
import { AdminProductsPage } from "./pages/AdminProductsPage";
import { AdminSchedulersPage } from "./pages/AdminSchedulersPage";
import { CategoryPage } from "./pages/CategoryPage";
import { HomePage } from "./pages/HomePage";
import { ProductPage } from "./pages/ProductPage";

export default function App() {
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    void Promise.all([getStoreSettings(), getCategories()]).then(([storeSettings, storeCategories]) => {
      setSettings(storeSettings);
      setCategories(storeCategories);
      document.title = storeSettings.store_name;
    });
  }, []);

  if (!settings) {
    return <div className="app-loading">Carregando loja...</div>;
  }

  return (
    <Routes>
      <Route element={<AppShell settings={settings} categories={categories} />}>
        <Route index element={<HomePage settings={settings} categories={categories} />} />
        <Route path="/categoria/:slug" element={<CategoryPage categories={categories} />} />
        <Route path="/produto/:slug" element={<ProductPage />} />
      </Route>
      <Route path="/admin/login" element={<AdminLoginPage settings={settings} />} />
      <Route path="/admin" element={<AdminDashboardPage settings={settings} />}>
        <Route index element={<Navigate to="/admin/produtos" replace />} />
        <Route path="produtos" element={<AdminProductsPage />} />
        <Route path="schedulers" element={<AdminSchedulersPage />} />
      </Route>
    </Routes>
  );
}
