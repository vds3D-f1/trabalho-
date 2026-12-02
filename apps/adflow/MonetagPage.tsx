import { useEffect, useState, type FormEvent } from 'react';
import { MONETAG_SUPPORTED_FORMATS, type AdSpace, type MonetagIntegrationConfig, type MonetagReportEntry } from '@adflow/shared';
import { CheckCircle2, Globe, Info, Plus, RefreshCw, Save, Trash2 } from 'lucide-react';
import { adflowApi } from '../lib/api';

export function MonetagPage() {
  const [config, setConfig] = useState<MonetagIntegrationConfig | null>(null);
  const [spaces, setSpaces] = useState<AdSpace[]>([]);
  const [reports, setReports] = useState<MonetagReportEntry[]>([]);
  const [verification, setVerification] = useState<Record<string, unknown> | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [isEnabled, setIsEnabled] = useState(false);
  const [siteDomain, setSiteDomain] = useState('');
  const [verificationMethod, setVerificationMethod] = useState<'meta_tag' | 'sw_file'>('meta_tag');
  const [verificationMetaTag, setVerificationMetaTag] = useState('');
  const [swJsContent, setSwJsContent] = useState('');

  const [editingSpaceId, setEditingSpaceId] = useState<string | null>(null);
  const [spaceZoneId, setSpaceZoneId] = useState('');
  const [spaceScriptHtml, setSpaceScriptHtml] = useState('');
  const [spaceDirectUrl, setSpaceDirectUrl] = useState('');

  const [newSpaceName, setNewSpaceName] = useState('');
  const [newSpaceSlug, setNewSpaceSlug] = useState('');
  const [newSpaceFormat, setNewSpaceFormat] = useState('monetag_multitag');

  const [repDate, setRepDate] = useState(new Date().toISOString().slice(0, 10));
  const [repZoneId, setRepZoneId] = useState('');
  const [repFormat, setRepFormat] = useState('MultiTag');
  const [repImpressions, setRepImpressions] = useState('0');
  const [repClicks, setRepClicks] = useState('0');
  const [repRevenueUsd, setRepRevenueUsd] = useState('0.00');

  const loadAll = async () => {
    try {
      const [cfgRes, repRes] = await Promise.all([adflowApi.getMonetagConfig(), adflowApi.getMonetagReports()]);
      setConfig(cfgRes.config);
      setSpaces(cfgRes.spaces);
      setReports(repRes.reports);
      setIsEnabled(cfgRes.config.is_enabled);
      setSiteDomain(cfgRes.config.site_domain);
      setVerificationMethod(cfgRes.config.verification_method);
      setVerificationMetaTag(cfgRes.config.verification_meta_tag);
      setSwJsContent(cfgRes.config.sw_js_content);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar integração Monetag.');
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleSaveConfig = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      const res = await adflowApi.updateMonetagConfig({
        is_enabled: isEnabled,
        site_domain: siteDomain,
        verification_method: verificationMethod,
        verification_meta_tag: verificationMetaTag,
        sw_js_content: swJsContent,
        api_endpoint_url: null
      });
      setConfig(res.config);
      setMessage('Configuração oficial da Monetag salva com sucesso (sem modificação nos códigos).');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar configuração.');
    }
  };

  const handleVerifyInstallation = async () => {
    setError(null);
    setMessage(null);
    try {
      const res = await adflowApi.verifyMonetag();
      setVerification(res.verification);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha na verificação técnica.');
    }
  };

  const startEditSpace = (s: AdSpace) => {
    setEditingSpaceId(s.id);
    setSpaceZoneId(s.monetag_zone_id ?? '');
    setSpaceScriptHtml(s.monetag_script_html ?? '');
    setSpaceDirectUrl(s.monetag_direct_url ?? '');
  };

  const saveSpaceCode = async (id: string) => {
    setError(null);
    await adflowApi.updateAdSpace(id, {
      monetag_zone_id: spaceZoneId || null,
      monetag_script_html: spaceScriptHtml || null,
      monetag_direct_url: spaceDirectUrl || null
    });
    setEditingSpaceId(null);
    await loadAll();
  };

  const handleCreateSpace = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const placement = newSpaceFormat === 'monetag_direct_link' ? 'direct_link' : 'global_head';
    await adflowApi.createAdSpace({
      slug: newSpaceSlug.trim().toLowerCase(),
      name: newSpaceName.trim(),
      description: 'Espaço oficial Monetag configurado no ADFLOW',
      source: 'monetag',
      format: newSpaceFormat,
      placement,
      is_active: false
    });
    setNewSpaceName('');
    setNewSpaceSlug('');
    await loadAll();
  };

  const handleAddOfficialReport = async (e: FormEvent) => {
    e.preventDefault();
    const revenueCents = Math.max(0, Math.round(Number(repRevenueUsd.replace(',', '.')) * 100));
    await adflowApi.createMonetagReport({
      report_date: repDate,
      zone_id: repZoneId || null,
      format: repFormat,
      impressions: Number(repImpressions),
      clicks: Number(repClicks),
      revenue_cents: Number.isFinite(revenueCents) ? revenueCents : 0,
      currency: 'USD'
    });
    await loadAll();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Integração Oficial Monetag</h1>
          <p className="text-sm text-slate-500">
            Cadastre os códigos oficiais fornecidos pela sua conta Monetag. Nenhum script é inventado ou alterado.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleVerifyInstallation()}
          className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2.5 text-xs font-bold text-white shadow hover:bg-purple-500"
        >
          <RefreshCw className="h-4 w-4" />
          Verificar Instalação Técnica no ADVIEW
        </button>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-xs text-indigo-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
        <div className="space-y-1">
          <p className="font-bold">Onde inserir os códigos oficiais da sua conta Monetag:</p>
          <p>
            1) No painel da Monetag, adicione o domínio do seu ADVIEW e copie a meta tag oficial ou o conteúdo do arquivo sw.js abaixo.
            2) Crie suas zonas (MultiTag, In-Page Push, Vignette, Direct Link, etc.) no painel da Monetag e cole o código oficial intacto em cada espaço abaixo antes de ativá-lo.
            3) Estatísticas oficiais de receita devem ser consultadas no painel oficial da Monetag e podem ser registradas na tabela inferior para histórico separado.
          </p>
        </div>
      </div>

      {message && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{message}</div>}
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}

      {verification && (
        <div className="space-y-1 rounded-2xl border border-slate-200 bg-white p-5 text-xs shadow-sm">
          <p className="font-bold text-slate-900">Resultado da Verificação Técnica ({String(verification.checkedAt)})</p>
          <p className="text-slate-700">{String(verification.summary)}</p>
          <p className="text-slate-500">
            ADVIEW acessível: {String(verification.adviewReachable)} • Meta Tag encontrada: {String(verification.metaTagFoundInAdview)} • sw.js ok: {String(verification.swJsEndpointOk)} • Espaços ativos com código: {String(verification.spacesWithCode)}/{String(verification.activeMonetagSpaces)}
          </p>
        </div>
      )}

      <form onSubmit={handleSaveConfig} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-purple-600" />
            <h2 className="text-base font-bold text-slate-900">Configuração Geral e Verificação de Domínio</h2>
          </div>
          <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={isEnabled}
              onChange={(e) => setIsEnabled(e.target.checked)}
              className="h-4 w-4 accent-purple-600"
            />
            Habilitar Monetag no ADVIEW
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Domínio Registrado na Monetag</label>
            <input
              value={siteDomain}
              onChange={(e) => setSiteDomain(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              placeholder="https://adview.seudominio.com"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Método de Verificação Oficial</label>
            <select
              value={verificationMethod}
              onChange={(e) => setVerificationMethod(e.target.value as 'meta_tag' | 'sw_file')}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="meta_tag">Meta Tag HTML</option>
              <option value="sw_file">Arquivo Service Worker (/sw.js)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            Meta Tag Oficial Monetag (cole exatamente como fornecida pelo painel Monetag)
          </label>
          <input
            value={verificationMetaTag}
            onChange={(e) => setVerificationMetaTag(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs"
            placeholder='<meta name="monetag" content="SEU_CODIGO_OFICIAL_AQUI">'
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            Conteúdo Oficial do arquivo sw.js (opcional — necessário para Push Notifications ou verificação por arquivo)
          </label>
          <textarea
            rows={4}
            value={swJsContent}
            onChange={(e) => setSwJsContent(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs"
            placeholder="// Cole aqui exatamente o conteúdo do arquivo sw.js baixado na sua conta Monetag"
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-slate-500">
            Último status: {config?.last_verification_message || 'Ainda não verificado'}
          </span>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-purple-600"
          >
            <Save className="h-4 w-4" /> Salvar Configuração
          </button>
        </div>
      </form>

      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">Espaços Publicitários Monetag</h2>

        <form onSubmit={handleCreateSpace} className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 md:grid-cols-4">
          <input
            required
            value={newSpaceName}
            onChange={(e) => setNewSpaceName(e.target.value)}
            placeholder="Nome do Espaço (ex: Popunder Principal)"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
          />
          <input
            required
            value={newSpaceSlug}
            onChange={(e) => setNewSpaceSlug(e.target.value)}
            placeholder="slug-unico (ex: monetag-popunder-1)"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
          />
          <select
            value={newSpaceFormat}
            onChange={(e) => setNewSpaceFormat(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
          >
            {MONETAG_SUPPORTED_FORMATS.map((fmt) => (
              <option key={fmt.format} value={fmt.format}>
                {fmt.label}
              </option>
            ))}
          </select>
          <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-purple-600">
            <Plus className="h-3.5 w-3.5" /> Novo Espaço Monetag
          </button>
        </form>

        <div className="space-y-3">
          {spaces.map((space) => (
            <div key={space.id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-slate-900">{space.name}</h3>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                      {space.format}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        space.verification_status === 'verified'
                          ? 'bg-emerald-50 text-emerald-700'
                          : space.verification_status === 'error'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {space.verification_status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Zone ID: {space.monetag_zone_id || 'Não cadastrado'} • Posição: {space.placement}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEditSpace(space)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-purple-400"
                  >
                    Inserir Código Oficial
                  </button>
                  <button
                    type="button"
                    onClick={() => void adflowApi.toggleAdSpace(space.id).then(loadAll)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold text-white ${
                      space.is_active ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-slate-600 hover:bg-slate-500'
                    }`}
                  >
                    {space.is_active ? 'Ativo no ADVIEW' : 'Desativado'}
                  </button>
                </div>
              </div>

              {editingSpaceId === space.id && (
                <div className="mt-4 space-y-3 border-t border-slate-200 pt-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Zone ID Oficial (Monetag)</label>
                    <input
                      value={spaceZoneId}
                      onChange={(e) => setSpaceZoneId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                      placeholder="Ex: 8472910"
                    />
                  </div>
                  {space.format === 'monetag_direct_link' ? (
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">URL Oficial do Direct Link / SmartLink</label>
                      <input
                        type="url"
                        value={spaceDirectUrl}
                        onChange={(e) => setSpaceDirectUrl(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                        placeholder="https://..."
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Tag de Script Oficial da Monetag (cole intacta, sem modificações)
                      </label>
                      <textarea
                        rows={3}
                        value={spaceScriptHtml}
                        onChange={(e) => setSpaceScriptHtml(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                        placeholder="Cole aqui a tag <script> oficial da Monetag"
                      />
                    </div>
                  )}
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingSpaceId(null)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => void saveSpaceCode(space.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Salvar Código Oficial
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <h2 className="text-base font-bold text-slate-900">Resultados Oficiais Monetag (Registro Manual / Conferência)</h2>
          <p className="text-xs text-slate-500">
            Consulte os valores reais diretamente no seu painel oficial da Monetag e registre aqui para manter histórico separado das métricas internas do ADVIEW.
          </p>
        </div>

        <form onSubmit={handleAddOfficialReport} className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 md:grid-cols-7">
          <input type="date" value={repDate} onChange={(e) => setRepDate(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs" />
          <input value={repZoneId} onChange={(e) => setRepZoneId(e.target.value)} placeholder="Zone ID" className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs" />
          <input value={repFormat} onChange={(e) => setRepFormat(e.target.value)} placeholder="Formato" className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs" />
          <input type="number" min={0} value={repImpressions} onChange={(e) => setRepImpressions(e.target.value)} placeholder="Impressões" className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs" />
          <input type="number" min={0} value={repClicks} onChange={(e) => setRepClicks(e.target.value)} placeholder="Cliques" className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs" />
          <input value={repRevenueUsd} onChange={(e) => setRepRevenueUsd(e.target.value)} placeholder="Receita USD" className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs" />
          <button type="submit" className="rounded-lg bg-purple-600 px-3 py-2 text-xs font-bold text-white hover:bg-purple-500">
            Registrar
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2">Data</th>
                <th className="py-2">Zona</th>
                <th className="py-2">Formato</th>
                <th className="py-2">Impressões</th>
                <th className="py-2">Cliques</th>
                <th className="py-2">Receita Informada</th>
                <th className="py-2 text-right">Excluir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reports.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-slate-500">
                    Nenhum relatório oficial Monetag registrado ainda.
                  </td>
                </tr>
              ) : (
                reports.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 font-medium">{String(r.report_date).slice(0, 10)}</td>
                    <td className="py-2">{r.zone_id || '—'}</td>
                    <td className="py-2">{r.format}</td>
                    <td className="py-2">{r.impressions}</td>
                    <td className="py-2">{r.clicks}</td>
                    <td className="py-2 font-bold text-slate-900">
                      {r.currency} {(r.revenue_cents / 100).toFixed(2)}
                    </td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        onClick={() => void adflowApi.deleteMonetagReport(r.id).then(loadAll)}
                        className="text-rose-600 hover:text-rose-800"
                      >
                        <Trash2 className="inline h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
