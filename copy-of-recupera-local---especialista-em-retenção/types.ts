
export enum Niche {
  SALAO = 'Salão / Estética / Clínica',
  DENTISTA = 'Dentista',
  MERCADO = 'Mercado / Pet Shop',
  OUTROS = 'Outros'
}

export type RiskSegment = 'PERDA_DEFINITIVA' | 'RECUPERAVEL' | 'ALTA_PROBABILIDADE';
export type InactivityTrend = 'up' | 'stable' | 'down';

export interface Customer {
  id: string;
  nome: string;
  telefone: string;
  ultimaCompra: Date;
  valorGasto: number;
  score: number;
  inativo: boolean;
  grupo: 'A' | 'B' | 'C';
  segmentoRisco: RiskSegment;
  diffDays: number;
  probabilidadeCancelamento: 'Baixa' | 'Média' | 'Alta';
}

export interface DashboardStats {
  totalClientes: number;
  totalInativos: number;
  percentualInatividade: number;
  healthScore: number;
  inactivityTrend: InactivityTrend;
  ticketMedio: number;
  dinheiroParado: number;
  perdaReal: {
    mensal: number;
    trimestral: number;
    anual: number;
  };
  roi: number;
  acumulado: {
    receitaTotal: number;
    receitaMes: number;
    clientesRecuperados: number;
  };
  alertaNovosCriticos: number;
  benchmark: {
    taxaUsuario: number;
    taxaNiche: number;
    percentualMercado: number;
    status: 'Acima' | 'Abaixo';
  };
  predicao60d: {
    perdaPotencial: number;
    riscoGeral: 'Baixo' | 'Médio' | 'Alto';
  };
  simulacaoCrescimento: {
    p5: number;
    p10: number;
    p15: number;
  };
  performanceHistory: Array<{
    month: string;
    sent: number;
    responses: number;
    recovered: number;
  }>;
}

export interface StrategyGroup {
  grupo: string;
  descricao: string;
  mensagens: {
    reaproximacao: string;
    beneficio: string;
    urgencia: string;
    followUp: string;
    intensiva_dia1: string;
    intensiva_dia3: string;
    intensiva_dia7: string;
  };
}
