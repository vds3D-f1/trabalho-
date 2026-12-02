import type { AdFormat, AgentRole } from './types.js';

export const MONETAG_SUPPORTED_FORMATS: Array<{
  format: AdFormat;
  label: string;
  requiresSwJs: boolean;
  description: string;
}> = [
  {
    format: 'monetag_multitag',
    label: 'MultiTag',
    requiresSwJs: false,
    description: 'Tag unificada da Monetag que combina múltiplos formatos autorizados automaticamente.'
  },
  {
    format: 'monetag_popunder',
    label: 'Popunder (OnClick)',
    requiresSwJs: false,
    description: 'Formato Popunder oficial configurado por Zone ID no painel Monetag.'
  },
  {
    format: 'monetag_push',
    label: 'Push Notifications',
    requiresSwJs: true,
    description: 'Notificações Push oficiais; requer o arquivo sw.js oficial na raiz do ADVIEW.'
  },
  {
    format: 'monetag_in_page_push',
    label: 'In-Page Push',
    requiresSwJs: false,
    description: 'Banner estilo notificação renderizado diretamente na página sem exigir sw.js.'
  },
  {
    format: 'monetag_vignette',
    label: 'Vignette Banner',
    requiresSwJs: false,
    description: 'Banner nativo em tela sobreposta gerenciado pelo script oficial da Monetag.'
  },
  {
    format: 'monetag_interstitial',
    label: 'Interstitial',
    requiresSwJs: false,
    description: 'Anúncio intersticial gerenciado pelo código oficial da zona.'
  },
  {
    format: 'monetag_direct_link',
    label: 'Direct Link / SmartLink',
    requiresSwJs: false,
    description: 'URL direta oficial da Monetag para botões ou links patrocinados dedicados.'
  }
];

export const AGENT_ROLE_DISTRIBUTION: Array<{
  role: AgentRole;
  count: number;
  prefix: string;
  intervalSeconds: number;
  taskTitle: string;
}> = [
  {
    role: 'Health Check',
    count: 12,
    prefix: 'Sentinel Health',
    intervalSeconds: 45,
    taskTitle: 'Verificar disponibilidade da API, PostgreSQL e ADVIEW'
  },
  {
    role: 'Route Tester',
    count: 12,
    prefix: 'Probe Route',
    intervalSeconds: 60,
    taskTitle: 'Testar tempo de resposta e integridade das rotas públicas e administrativas'
  },
  {
    role: 'Campaign Auditor',
    count: 11,
    prefix: 'Auditor Campanha',
    intervalSeconds: 90,
    taskTitle: 'Auditar vigência, limites diários e URLs de destino de campanhas aprovadas'
  },
  {
    role: 'Error Detector',
    count: 11,
    prefix: 'Sentinel Erro',
    intervalSeconds: 60,
    taskTitle: 'Inspecionar logs de erro recentes e detectar recorrências acima do limite'
  },
  {
    role: 'Report Analyzer',
    count: 11,
    prefix: 'Analista Relatório',
    intervalSeconds: 120,
    taskTitle: 'Consolidar estatísticas internas válidas e comparar com relatórios Monetag registrados'
  },
  {
    role: 'Data Organizer',
    count: 11,
    prefix: 'Curador Dados',
    intervalSeconds: 180,
    taskTitle: 'Organizar histórico de tarefas antigas, checar integridade referencial e métricas diárias'
  },
  {
    role: 'SLA Monitor',
    count: 11,
    prefix: 'Guardião SLA',
    intervalSeconds: 60,
    taskTitle: 'Medir latência média, taxa de sucesso do worker e cumprimento de SLA'
  },
  {
    role: 'Integration Verifier',
    count: 11,
    prefix: 'Verificador Monetag',
    intervalSeconds: 120,
    taskTitle: 'Verificar integridade da meta tag, rota /sw.js e espaços configurados sem alterar scripts'
  },
  {
    role: 'IVT Auditor',
    count: 10,
    prefix: 'Auditor IVT',
    intervalSeconds: 90,
    taskTitle: 'Detectar picos anômalos, rajadas de IP ou padrões de tráfego inválido em visualizações'
  }
];

export interface AgentBlueprint {
  code: string;
  name: string;
  role: AgentRole;
  intervalSeconds: number;
  defaultTask: string;
}

export function build100AgentBlueprints(): AgentBlueprint[] {
  const list: AgentBlueprint[] = [];
  let seq = 1;

  for (const group of AGENT_ROLE_DISTRIBUTION) {
    for (let i = 1; i <= group.count; i += 1) {
      const code = `AG-${String(seq).padStart(3, '0')}`;
      list.push({
        code,
        name: `${group.prefix} #${String(i).padStart(2, '0')}`,
        role: group.role,
        intervalSeconds: group.intervalSeconds + ((i % 4) * 10),
        defaultTask: group.taskTitle
      });
      seq += 1;
    }
  }

  return list;
}

export const AGENT_BLUEPRINTS_100: AgentBlueprint[] = build100AgentBlueprints();
