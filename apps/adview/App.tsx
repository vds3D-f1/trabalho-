import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import type { PublicAdviewPayload } from '@adflow/shared';
import { Layout } from './components/Layout';
import { MonetagHeadAndScripts } from './components/MonetagManager';
import { fetchPublicAdviewData } from './lib/api';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { CookiesPage } from './pages/CookiesPage';
import { HomePage } from './pages/HomePage';
import { PrivacyPage } from './pages/PrivacyPage';
import { TermsPage } from './pages/TermsPage';

export function App() {
  const [data, setData] = useState<PublicAdviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchPublicAdviewData()
      .then((payload) => {
        if (!active) return;
        setData(payload);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Erro ao carregar o ADVIEW.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <BrowserRouter>
      {data && <MonetagHeadAndScripts monetag={data.monetag} />}
      <Layout
        siteName={data?.site_name || 'ADVIEW'}
        tagline={data?.tagline || 'Vitrine Direta de Publicidade e Campanhas Verificadas'}
      >
        <Routes>
          <Route path="/" element={<HomePage data={data} loading={loading} error={error} />} />
          <Route path="/sobre" element={<AboutPage />} />
          <Route path="/privacidade" element={<PrivacyPage />} />
          <Route path="/cookies" element={<CookiesPage />} />
          <Route path="/termos" element={<TermsPage />} />
          <Route path="/contato" element={<ContactPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;
