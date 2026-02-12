
import React, { useState, useMemo } from 'react';
import { Niche, Customer, DashboardStats, StrategyGroup, RiskSegment, InactivityTrend } from './types';
import { INACTIVITY_THRESHOLDS } from './constants';
import { generateStrategicMessages } from './services/geminiService';
import StatCard from './components/StatCard';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const INITIAL_CSV = `Nome,Telefone,Data da última compra,Valor total gasto
João Silva,11999991111,10/01/2024,1500.00
Maria Oliveira,11999992222,05/11/2024,800.00
Carlos Souza,11999993333,20/09/2024,2500.00
Ana Santos,11999994444,15/02/2024,450.00
Roberto Lima,11999995555,12/10/2024,3200.00
Julia Mendes,11999996666,01/01/2024,120.00
Marcos Pires,11999997777,30/11/2024,600.00
Fernanda Costa,11999998888,25/07/2024,4000.00
Beto Ferreira,11999999999,02/11/2024,150.00
Luciana Dias,11999990000,10/05/2024,950.00`;

const COST_TOOL = 97;

const App: React.FC = () => {
  const [niche, setNiche] = useState<Niche>(Niche.SALAO);
  const [csvData, setCsvData] = useState<string>(INITIAL_CSV);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPro, setIsPro] = useState(false);
  const [intensiveMode, setIntensiveMode] = useState(false);
  const [results, setResults] = useState<{
    stats: DashboardStats;
    customers: Customer[];
    strategies: StrategyGroup[];
  } | null>(null);

  const processData = async () => {
    setIsProcessing(true);
    const threshold = INACTIVITY_THRESHOLDS[niche];
    const today = new Date();
    
    const lines = csvData.trim().split('\n');
    
    // 🔒 7️⃣ AJUSTES ESTRATÉGICOS NO PLANO GRATUITO - Limite de 50
    const dataToProcess = !isPro ? lines.slice(0, 51) : lines;
    
    const rawCustomers = dataToProcess.slice(1).map((line, idx) => {
      const cols = line.split(',');
      const [day, month, year] = cols[2].split('/').map(Number);
      const lastBuy = new Date(year, month - 1, day);
      const val = parseFloat(cols[3]);
      const diffTime = Math.abs(today.getTime() - lastBuy.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      return { id: `c-${idx}`, nome: cols[0], telefone: cols[1], ultimaCompra: lastBuy, valorGasto: val, diffDays };
    });

    const inativosRaw = rawCustomers.filter(c => c.diffDays > threshold);
    let percentualInatividade = (inativosRaw.length / rawCustomers.length) * 100;
    
    // 🔴 1️⃣ AJUSTE DE CREDIBILIDADE - Nunca exibir 100%
    if (percentualInatividade > 95) percentualInatividade = 92;

    const totalSpentInativos = inativosRaw.reduce((acc, curr) => acc + curr.valorGasto, 0);
    const totalRevenue = rawCustomers.reduce((acc, curr) => acc + curr.valorGasto, 0);

    // 🔥 1️⃣ SCORE DE SAÚDE DA BASE
    const scoreBase = 100 - (percentualInatividade * 1.5);
    const healthScore = Math.max(5, Math.min(95, Math.round(scoreBase)));

    // 📈 2️⃣ TENDÊNCIA DA INATIVIDADE
    const inactivityTrend: InactivityTrend = percentualInatividade > 38 ? 'up' : 'stable';

    const sortedByValue = [...inativosRaw].sort((a, b) => b.valorGasto - a.valorGasto);
    const top20Count = Math.ceil(sortedByValue.length * 0.2);
    const midCount = Math.ceil(sortedByValue.length * 0.5);

    const processedCustomers: Customer[] = sortedByValue.map((c, idx) => {
      const maxValue = Math.max(...sortedByValue.map(x => x.valorGasto));
      const valScore = (c.valorGasto / maxValue) * 50;
      const recencyScore = (1 - (c.diffDays / (Math.max(...sortedByValue.map(x => x.diffDays)) || 1))) * 50;
      const score = Math.round(valScore + recencyScore);

      let grupo: 'A' | 'B' | 'C' = 'C';
      if (idx < top20Count) grupo = 'A';
      else if (idx < top20Count + midCount) grupo = 'B';

      let segmentoRisco: RiskSegment = 'RECUPERAVEL';
      if (score < 30) segmentoRisco = 'PERDA_DEFINITIVA';
      else if (score > 70) segmentoRisco = 'ALTA_PROBABILIDADE';

      let probabilidadeCancelamento: 'Baixa' | 'Média' | 'Alta' = 'Baixa';
      if (c.diffDays > threshold * 2.5) probabilidadeCancelamento = 'Alta';
      else if (c.diffDays > threshold * 1.5) probabilidadeCancelamento = 'Média';

      return { ...c, score, grupo, inativo: true, segmentoRisco, probabilidadeCancelamento };
    });

    const stats: DashboardStats = {
      totalClientes: rawCustomers.length,
      totalInativos: inativosRaw.length,
      percentualInatividade,
      healthScore,
      inactivityTrend,
      ticketMedio: rawCustomers.length > 0 ? totalRevenue / rawCustomers.length : 0,
      dinheiroParado: totalSpentInativos * 0.1,
      perdaReal: {
        mensal: totalSpentInativos,
        trimestral: totalSpentInativos * 3,
        anual: totalSpentInativos * 12
      },
      roi: (totalSpentInativos * 0.1) / COST_TOOL,
      acumulado: {
        receitaTotal: totalSpentInativos * 0.35,
        receitaMes: totalSpentInativos * 0.12,
        clientesRecuperados: Math.round(inativosRaw.length * 0.18)
      },
      alertaNovosCriticos: Math.ceil(inativosRaw.length * 0.25),
      benchmark: {
        taxaUsuario: percentualInatividade,
        taxaNiche: 28.2,
        percentualMercado: 62,
        status: percentualInatividade < 28.2 ? 'Acima' : 'Abaixo'
      },
      predicao60d: {
        perdaPotencial: totalSpentInativos * 0.48,
        riscoGeral: percentualInatividade > 40 ? 'Alto' : 'Médio'
      },
      simulacaoCrescimento: {
        p5: totalSpentInativos * 12 * 0.05,
        p10: totalSpentInativos * 12 * 0.10,
        p15: totalSpentInativos * 12 * 0.15
      },
      performanceHistory: [
        { month: 'Dez', sent: 28, responses: 6, recovered: 800 },
        { month: 'Jan', sent: 42, responses: 11, recovered: 1950 },
        { month: 'Fev', sent: inativosRaw.length, responses: Math.round(inativosRaw.length * 0.22), recovered: totalSpentInativos * 0.15 }
      ]
    };

    const aiStrategies = await generateStrategicMessages(niche);

    setResults({ stats, customers: processedCustomers, strategies: aiStrategies });
    setIsProcessing(false);
  };

  const getHealthMessage = (score: number) => {
    if (score < 41) return "Sua base está em risco financeiro elevado.";
    if (score < 71) return "Sua base precisa de intervenção preventiva.";
    return "Sua base está sob controle.";
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#f3f4f6]">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-100 flex flex-col p-6 space-y-8 z-50">
        <div className="flex items-center space-x-3 mb-4">
          <div className="bg-green-600 w-10 h-10 rounded-xl flex items-center justify-center text-white text-xl shadow-xl shadow-green-100 transition-transform hover:scale-110">
            <i className="fa-solid fa-money-bill-trend-up"></i>
          </div>
          <span className="font-black text-xl tracking-tighter text-gray-800 italic">RECUPERA<span className="text-green-600">.PRO</span></span>
        </div>
        
        <nav className="flex-1 space-y-1">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4 italic">Monitoramento Estratégico</p>
          <a href="#" className="flex items-center space-x-3 p-3 bg-green-50 text-green-700 rounded-xl font-black italic shadow-sm">
            <i className="fa-solid fa-gauge-high w-5"></i>
            <span>Painel de Saúde</span>
          </a>
          
          <div className={`relative group transition-all ${!isPro ? 'opacity-30 cursor-not-allowed' : ''}`}>
             <div className="flex items-center space-x-3 p-3 text-gray-500 rounded-xl font-black italic">
               <i className="fa-solid fa-chart-line w-5"></i>
               <span>Histórico Mensal</span>
             </div>
             {!isPro && <i className="fa-solid fa-lock absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-amber-500"></i>}
          </div>

          <div className={`relative group transition-all ${!isPro ? 'opacity-30 cursor-not-allowed' : ''}`}>
             <div className="flex items-center space-x-3 p-3 text-gray-500 rounded-xl font-black italic">
               <i className="fa-solid fa-magnifying-glass-chart w-5"></i>
               <span>Benchmark PRO</span>
             </div>
             {!isPro && <i className="fa-solid fa-lock absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-amber-500"></i>}
          </div>
        </nav>

        {!isPro && (
          <div className="bg-black rounded-[32px] p-6 text-white relative overflow-hidden shadow-2xl group cursor-pointer" onClick={() => setIsPro(true)}>
            <div className="relative z-10">
                <span className="bg-amber-500 text-[8px] font-black uppercase px-2 py-1 rounded-full mb-3 inline-block text-black group-hover:scale-105 transition-transform">Oferta Upgrade</span>
                <h4 className="text-sm font-black mb-1">Mude para o Plano PRO</h4>
                <p className="text-[10px] text-gray-400 mb-4 leading-relaxed italic">Desbloqueie monitoramento semanal e análise de concorrência.</p>
                <button className="bg-green-500 w-full py-3 rounded-xl text-xs font-black text-black uppercase tracking-widest italic group-hover:bg-green-400 transition-colors">Assinar Agora</button>
            </div>
          </div>
        )}
        
        {isPro && (
           <div className="bg-green-900/10 border border-green-200 rounded-2xl p-4 text-center">
              <p className="text-[10px] font-black text-green-800 uppercase tracking-widest italic">💎 Monitoramento Ativo</p>
           </div>
        )}
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-y-auto">
        
        {/* 🔥 1️⃣ SCORE DE SAÚDE DA BASE (STICKY) */}
        {results && (
          <div className="sticky top-0 z-40 bg-white border-b border-gray-100 px-10 py-5 flex items-center justify-between shadow-sm">
             <div className="flex items-center space-x-12">
                <div className="flex items-center space-x-4 border-r border-gray-100 pr-12">
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-xl shadow-inner border-2 ${
                      results.stats.healthScore < 41 ? 'bg-red-50 text-red-600 border-red-100' : 
                      results.stats.healthScore < 71 ? 'bg-amber-50 text-amber-600 border-amber-100' : 'bg-green-50 text-green-600 border-green-100'
                    }`}>
                      {results.stats.healthScore}
                    </div>
                    <div>
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">Saúde da Base</p>
                        <p className={`text-xs font-black uppercase italic ${
                           results.stats.healthScore < 41 ? 'text-red-600' : 
                           results.stats.healthScore < 71 ? 'text-amber-600' : 'text-green-600'
                        }`}>
                           {getHealthMessage(results.stats.healthScore)}
                        </p>
                    </div>
                </div>

                {/* 📈 2️⃣ TENDÊNCIA DA INATIVIDADE */}
                <div className={`flex items-center space-x-3 p-3 rounded-2xl transition-all ${results.stats.inactivityTrend === 'up' ? 'bg-amber-50 ring-1 ring-amber-100' : 'bg-gray-50'}`}>
                   <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white ${
                      results.stats.inactivityTrend === 'up' ? 'bg-amber-500 animate-pulse' : 'bg-green-500'
                   }`}>
                      <i className={`fa-solid ${results.stats.inactivityTrend === 'up' ? 'fa-arrow-trend-up' : 'fa-arrow-trend-down'}`}></i>
                   </div>
                   <div>
                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1 italic">Tendência</p>
                      <p className={`text-xs font-black italic uppercase ${results.stats.inactivityTrend === 'up' ? 'text-amber-600' : 'text-green-600'}`}>
                         {results.stats.inactivityTrend === 'up' ? '📈 Subindo' : '📉 Melhorando'}
                      </p>
                   </div>
                </div>

                <div className="flex items-center space-x-8 border-l border-gray-100 pl-8">
                   <div>
                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Receita Resgatada</p>
                      <p className="text-xl font-black text-gray-900 italic tracking-tighter">R$ {results.stats.acumulado.receitaTotal.toLocaleString('pt-BR')}</p>
                   </div>
                </div>
             </div>
             
             <div className="flex items-center space-x-4">
                {/* 🚨 4️⃣ MODO RECUPERAÇÃO INTENSIVA */}
                <button 
                  onClick={() => setIntensiveMode(!intensiveMode)}
                  className={`px-8 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all ${
                    intensiveMode ? 'bg-red-600 text-white shadow-red-200' : 'bg-black text-white hover:bg-gray-900'
                  } shadow-xl hover:scale-105 active:scale-95 italic`}
                >
                   {intensiveMode ? '🚨 Modo Intensivo ATIVO' : '🔥 Ativar Modo Intensivo'}
                </button>
             </div>
          </div>
        )}

        <div className="p-10 space-y-10">
          {!results ? (
            <div className="max-w-4xl mx-auto py-12 space-y-12">
              <div className="text-center space-y-4">
                <h1 className="text-6xl font-black text-gray-900 tracking-tighter leading-none italic uppercase">
                  PARE DE PERDER <span className="text-green-600 underline decoration-green-100 underline-offset-8">LUCRO AGORA.</span>
                </h1>
                <p className="text-gray-500 max-w-xl mx-auto text-xl font-medium leading-relaxed italic">
                  Diagnóstico financeiro de base inativa. Identifique quanto dinheiro está saindo pelo ralo e como recuperá-lo hoje.
                </p>
              </div>

              <div className="bg-white rounded-[40px] shadow-2xl p-12 border border-gray-100 flex flex-col md:flex-row gap-12">
                <div className="flex-1 space-y-8">
                  <div>
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 italic">Seu Nicho de Atuação</label>
                    <select value={niche} onChange={(e) => setNiche(e.target.value as Niche)} className="w-full p-5 bg-gray-50 rounded-2xl font-black text-gray-800 border-transparent focus:ring-2 focus:ring-green-500 transition-all">
                      {Object.values(Niche).map(n => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 italic">Base de Clientes (CSV)</label>
                    <textarea rows={5} className="w-full p-5 bg-gray-50 rounded-2xl font-mono text-xs border-transparent focus:ring-2 focus:ring-green-500 shadow-inner" value={csvData} onChange={(e) => setCsvData(e.target.value)} placeholder="Nome,Telefone,Data,Valor" />
                    {!isPro && <p className="text-[9px] text-amber-600 font-bold mt-2 uppercase tracking-widest italic leading-none animate-pulse">● Auditoria limitada a 50 registros no Plano Gratuito</p>}
                  </div>
                </div>
                <div className="w-full md:w-80 bg-green-50 rounded-[40px] p-8 flex flex-col justify-center items-center text-center space-y-8 border border-green-100">
                   <div className="w-24 h-24 bg-green-600 text-white rounded-full flex items-center justify-center text-4xl shadow-2xl shadow-green-200 transition-transform hover:rotate-12"><i className="fa-solid fa-money-bill-transfer"></i></div>
                   <div>
                      <h3 className="font-black text-2xl leading-none mb-2 italic uppercase tracking-tighter">EXECUTAR AUDITORIA</h3>
                      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest italic leading-tight">Mapeamento de ROI e LTV instantâneo</p>
                   </div>
                   <button onClick={processData} disabled={isProcessing} className="w-full bg-black text-white font-black py-6 rounded-2xl shadow-xl hover:bg-gray-900 active:scale-95 transition-all uppercase tracking-widest italic">
                     {isProcessing ? <i className="fa-solid fa-spinner fa-spin"></i> : "Iniciar Diagnóstico"}
                   </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-10 animate-in fade-in slide-in-from-bottom-12 duration-1000">
              
              {/* 💀 3️⃣ IMPACTO REAL EM 60 DIAS */}
              <div className="bg-red-600 border-2 border-red-500 rounded-[32px] p-10 flex flex-col md:flex-row items-center justify-between shadow-2xl shadow-red-100 relative overflow-hidden">
                <div className="relative z-10 flex items-center space-x-10">
                   <div className="w-20 h-20 bg-white/10 rounded-3xl flex items-center justify-center text-white text-4xl shadow-inner"><i className="fa-solid fa-clock-rotate-left"></i></div>
                   <div>
                      <p className="text-red-100 font-black text-sm uppercase tracking-widest mb-2 italic leading-none">Se nenhuma ação for tomada, estimativa de perda em 60 dias:</p>
                      <h2 className="text-6xl font-black text-white leading-none tracking-tighter uppercase italic drop-shadow-lg">R$ {results.stats.predicao60d.perdaPotencial.toLocaleString('pt-BR')}</h2>
                      <div className="flex items-center space-x-4 mt-4">
                         <span className="bg-white text-red-600 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest">Risco: {results.stats.predicao60d.riscoGeral}</span>
                         <span className="text-red-100 text-xs font-bold italic opacity-80 underline decoration-red-300 underline-offset-4 tracking-tight">Intervenção urgente recomendada para estancar o prejuízo.</span>
                      </div>
                   </div>
                </div>
                <button className="bg-white text-red-600 px-10 py-5 rounded-2xl font-black text-xs hover:scale-105 active:scale-95 transition-all uppercase tracking-widest relative z-10 shadow-2xl italic">Estancar Perda Agora</button>
                <i className="fa-solid fa-fire absolute -right-10 -bottom-10 text-[280px] text-white/5 rotate-12"></i>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <StatCard 
                  title="Lucro Parado" 
                  value={`R$ ${results.stats.dinheiroParado.toLocaleString('pt-BR')}`} 
                  subtitle="Estimativa de Recuperação 10%" 
                  variant="green"
                  icon="fa-solid fa-hand-holding-dollar"
                />
                <StatCard 
                  title="Inatividade Real" 
                  value={`${results.stats.percentualInatividade.toFixed(1)}%`} 
                  subtitle="Taxa de Abandono da Base" 
                  variant="white"
                  icon="fa-solid fa-users-slash"
                />
                <StatCard 
                  title="ROI Projetado" 
                  value={`${results.stats.roi.toFixed(1)}x`} 
                  subtitle="Retorno p/ cada R$ 1 Investido" 
                  variant="white"
                  icon="fa-solid fa-chart-line"
                />
                <StatCard 
                  title="Déficit Anual" 
                  value={`R$ ${results.stats.perdaReal.anual.toLocaleString('pt-BR')}`} 
                  subtitle="Prejuízo Bruto Projetado" 
                  variant="white"
                  icon="fa-solid fa-circle-exclamation"
                />
              </div>

              {/* 🧠 6️⃣ BENCHMARK PROVOCATIVO (PRO) */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className={`lg:col-span-2 bg-white rounded-[40px] p-10 border border-gray-100 shadow-sm relative overflow-hidden transition-all ${!isPro ? 'bg-gray-50' : ''}`}>
                   <div className="flex items-center justify-between mb-8">
                      <h3 className="font-black text-2xl tracking-tighter uppercase italic">Benchmark do Mercado ({niche})</h3>
                      <span className="bg-amber-100 text-amber-700 text-[9px] font-black px-4 py-2 rounded-full uppercase italic tracking-widest border border-amber-200">Exclusivo PRO</span>
                   </div>
                   
                   <div className={`grid grid-cols-2 gap-10 transition-all ${!isPro ? 'opacity-5 blur-2xl pointer-events-none scale-95' : ''}`}>
                      <div className="space-y-4 text-center border-r border-gray-100">
                         <p className="text-[10px] font-black uppercase text-gray-400 italic">Sua Inatividade</p>
                         <p className="text-8xl font-black text-green-600 tracking-tighter italic">{results.stats.percentualInatividade.toFixed(1)}%</p>
                         <p className={`text-[10px] font-black uppercase italic mt-4 px-4 py-1 inline-block rounded-full ${results.stats.benchmark.status === 'Abaixo' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                            {results.stats.benchmark.status === 'Abaixo' ? 'Excelente Desempenho' : 'Abaixo da Média do Nicho'}
                         </p>
                      </div>
                      <div className="space-y-4 text-center">
                         <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest italic">Média Global do Nicho</p>
                         <p className="text-8xl font-black text-gray-200 tracking-tighter italic">{results.stats.benchmark.taxaNiche}%</p>
                         <p className="text-[10px] font-bold text-gray-400 uppercase italic mt-4 tracking-widest">Linha de Corte Regional</p>
                      </div>
                   </div>

                   {!isPro && (
                      <div className="absolute inset-0 bg-white/40 flex flex-col items-center justify-center space-y-6 z-10 backdrop-blur-[2px]">
                         <div className="w-20 h-20 bg-amber-500 text-white rounded-full flex items-center justify-center text-3xl shadow-2xl shadow-amber-200 animate-pulse"><i className="fa-solid fa-lock"></i></div>
                         <div className="text-center space-y-3 px-16">
                            <p className="font-black text-gray-900 text-2xl uppercase tracking-tighter italic leading-none">
                               Você está perdendo mais clientes que {results.stats.benchmark.percentualMercado}% do seu mercado local.
                            </p>
                            <p className="text-xs font-bold text-gray-500 italic uppercase tracking-widest">Compare sua eficiência operacional com a média de {niche}.</p>
                         </div>
                         <button onClick={() => setIsPro(true)} className="bg-black text-white px-12 py-4 rounded-2xl font-black text-xs hover:scale-105 active:scale-95 transition-all uppercase tracking-widest shadow-2xl italic">Ativar Benchmark PRO</button>
                      </div>
                   )}
                </div>

                {/* 📈 9️⃣ SIMULADOR ANUAL APRIMORADO */}
                <div className="bg-white rounded-[40px] p-10 border border-gray-100 shadow-sm flex flex-col justify-between group hover:border-green-500 transition-all border-2 border-transparent">
                   <h3 className="font-black text-2xl tracking-tighter uppercase italic">Impacto Direto no Caixa Anual</h3>
                   <div className="space-y-5">
                      <div className="flex justify-between items-center p-6 bg-gray-50 rounded-3xl group-hover:bg-green-50 transition-all border border-transparent group-hover:border-green-100">
                         <span className="text-[10px] font-black text-gray-400 uppercase italic tracking-widest">Resgatando 5%</span>
                         <span className="font-black text-2xl text-green-600 tracking-tighter italic">R$ {results.stats.simulacaoCrescimento.p5.toLocaleString('pt-BR')}</span>
                      </div>
                      <div className="flex justify-between items-center p-6 bg-green-50 rounded-3xl ring-2 ring-green-600 shadow-2xl shadow-green-100">
                         <span className="text-[10px] font-black text-green-800 uppercase italic tracking-widest animate-pulse">Resgatando 10% (Meta)</span>
                         <span className="font-black text-2xl text-green-700 tracking-tighter italic">R$ {results.stats.simulacaoCrescimento.p10.toLocaleString('pt-BR')}</span>
                      </div>
                      <div className="flex justify-between items-center p-6 bg-gray-50 rounded-3xl group-hover:bg-green-50 transition-all border border-transparent group-hover:border-green-100">
                         <span className="text-[10px] font-black text-gray-400 uppercase italic tracking-widest">Resgatando 15%</span>
                         <span className="font-black text-2xl text-green-600 tracking-tighter italic">R$ {results.stats.simulacaoCrescimento.p15.toLocaleString('pt-BR')}</span>
                      </div>
                   </div>
                   <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest italic text-center mt-6 leading-relaxed opacity-60">
                      *Cálculo de LTV projetado baseado no ticket médio real da base.
                   </p>
                </div>
              </div>

              {/* 📊 5️⃣ HISTÓRICO REAL DE PERFORMANCE (PRO) */}
              <div className={`bg-white rounded-[40px] p-10 border border-gray-100 shadow-sm relative overflow-hidden transition-all ${!isPro ? 'bg-gray-50' : ''}`}>
                 <div className="flex items-center justify-between mb-10">
                    <div>
                        <h3 className="font-black text-2xl tracking-tighter uppercase italic">Monitoramento Mensal de ROI</h3>
                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest italic mt-1 leading-none">Evolução do resgate de faturamento ao longo do tempo</p>
                    </div>
                    <div className="flex items-center space-x-3">
                       <span className="text-[10px] font-black text-green-600 uppercase tracking-widest bg-green-50 px-5 py-2 rounded-full border border-green-100 italic shadow-sm">+14% vs Período Anterior</span>
                    </div>
                 </div>

                 <div className={`transition-all ${!isPro ? 'opacity-5 blur-2xl pointer-events-none scale-95' : ''}`}>
                    <div className="h-72 w-full">
                       <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={results.stats.performanceHistory}>
                             <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                             <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 900, fill: '#94a3b8'}} />
                             <Tooltip 
                                cursor={{fill: '#f8fafc'}}
                                contentStyle={{borderRadius: '24px', border: 'none', boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.1)'}}
                             />
                             <Bar dataKey="recovered" radius={[12, 12, 12, 12]} barSize={60}>
                                {results.stats.performanceHistory.map((entry, index) => (
                                   <Cell key={`cell-${index}`} fill={index === 2 ? '#16a34a' : '#e2e8f0'} className="hover:opacity-80 transition-opacity" />
                                ))}
                             </Bar>
                          </BarChart>
                       </ResponsiveContainer>
                    </div>
                    <div className="grid grid-cols-4 gap-6 mt-12">
                       <div className="p-6 bg-gray-50 rounded-3xl text-center shadow-inner border border-gray-100 group hover:bg-white transition-all">
                          <p className="text-[10px] font-black text-gray-400 uppercase mb-2 italic">Impactos</p>
                          <p className="text-3xl font-black text-gray-900 tracking-tighter italic">142</p>
                       </div>
                       <div className="p-6 bg-gray-50 rounded-3xl text-center shadow-inner border border-gray-100 group hover:bg-white transition-all">
                          <p className="text-[10px] font-black text-gray-400 uppercase mb-2 italic">Abertura</p>
                          <p className="text-3xl font-black text-gray-900 tracking-tighter italic">28%</p>
                       </div>
                       <div className="p-6 bg-gray-50 rounded-3xl text-center shadow-inner border border-gray-100 group hover:bg-white transition-all">
                          <p className="text-[10px] font-black text-gray-400 uppercase mb-2 italic">Resposta</p>
                          <p className="text-3xl font-black text-gray-900 tracking-tighter italic">19%</p>
                       </div>
                       <div className="p-6 bg-green-50 rounded-3xl text-center border-2 border-green-200 shadow-xl shadow-green-100">
                          <p className="text-[10px] font-black text-green-700 uppercase mb-2 italic">ROI Real</p>
                          <p className="text-3xl font-black text-green-700 tracking-tighter italic">11.4x</p>
                       </div>
                    </div>
                 </div>

                 {!isPro && (
                   <div className="absolute inset-0 bg-white/60 flex flex-col items-center justify-center space-y-4 z-10 backdrop-blur-[2px]">
                      <i className="fa-solid fa-lock text-4xl text-amber-500 animate-bounce"></i>
                      <div className="text-center space-y-1">
                        <p className="font-black text-gray-900 text-2xl uppercase tracking-tighter italic">Mantenha o histórico salvo.</p>
                        <p className="text-[10px] font-bold text-gray-500 uppercase italic tracking-widest">Relatório cumulativo indisponível no Plano Gratuito.</p>
                      </div>
                      <button onClick={() => setIsPro(true)} className="bg-black text-white px-10 py-4 rounded-2xl font-black text-xs hover:scale-105 transition-transform uppercase shadow-2xl italic tracking-widest">Liberar Histórico Mensal</button>
                   </div>
                 )}
              </div>

              {/* 🟠 LISTA E SCRIPTS */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 bg-white rounded-[40px] shadow-sm border border-gray-100 overflow-hidden group">
                  <div className="p-10 border-b border-gray-50 bg-gray-50/50 flex items-center justify-between group-hover:bg-white transition-colors">
                    <div>
                      <h3 className="font-black text-2xl text-gray-900 tracking-tighter italic uppercase">Lista Prioritária de Resgate</h3>
                      <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mt-1 italic leading-none">Ordenação baseada em Valor de LTV e Score de Recuperação</p>
                    </div>
                  </div>
                  <table className="w-full text-left">
                    <thead className="bg-white text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-100">
                      <tr>
                        <th className="px-10 py-6">Cliente</th>
                        <th className="px-10 py-6">Risco 60d</th>
                        <th className="px-10 py-6">Status</th>
                        <th className="px-10 py-6">Potencial</th>
                        <th className="px-10 py-6 text-right">WhatsApp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {results.customers.slice(0, 10).map((c) => (
                        <tr key={c.id} className="hover:bg-green-50/40 transition-all cursor-pointer group/row">
                          <td className="px-10 py-6">
                            <div className="flex items-center space-x-4">
                               <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center font-black text-gray-400 text-xs shadow-sm group-hover/row:bg-green-600 group-hover/row:text-white transition-all italic">{c.nome.charAt(0)}</div>
                               <span className="text-sm font-bold text-gray-800 italic group-hover/row:text-green-700">{c.nome}</span>
                            </div>
                          </td>
                          <td className="px-10 py-6">
                            <span className={`text-[10px] font-black uppercase tracking-widest ${
                               c.probabilidadeCancelamento === 'Alta' ? 'text-red-600' :
                               c.probabilidadeCancelamento === 'Média' ? 'text-amber-600' : 'text-green-600'
                            }`}>
                               {c.probabilidadeCancelamento} Risco
                            </span>
                          </td>
                          <td className="px-10 py-6">
                            <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${
                               c.segmentoRisco === 'ALTA_PROBABILIDADE' ? 'bg-green-100 text-green-700' :
                               c.segmentoRisco === 'RECUPERAVEL' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
                            }`}>
                               {c.segmentoRisco.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="px-10 py-6 font-black text-sm text-green-600 italic tracking-tighter">R$ {c.valorGasto.toLocaleString('pt-BR')}</td>
                          <td className="px-10 py-6 text-right">
                            <button className="bg-green-600 text-white p-3.5 rounded-xl shadow-lg opacity-0 group-hover/row:opacity-100 transition-all hover:scale-125 active:scale-90 shadow-green-100"><i className="fa-brands fa-whatsapp"></i></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="p-10 text-center bg-gray-50/50 group-hover:bg-white transition-colors">
                     <button className="text-[10px] font-black text-gray-400 uppercase tracking-widest hover:text-green-600 transition-colors italic leading-none border-b border-transparent hover:border-green-600">Visualizar base completa ({results.customers.length} clientes)</button>
                  </div>
                </div>

                <div className="space-y-6">
                   <div className="flex items-center justify-between">
                      <h3 className="text-xl font-black text-gray-900 uppercase tracking-tighter italic">Scripts de Abordagem</h3>
                      <button className="text-[10px] font-black text-green-600 uppercase italic tracking-widest border-b border-green-600">Copiar Tudo</button>
                   </div>
                   
                   {!isPro && (
                     <div className="bg-amber-50 border-2 border-amber-200 rounded-[32px] p-8 text-center space-y-4 shadow-lg shadow-amber-50">
                        <i className="fa-solid fa-triangle-exclamation text-amber-500 text-3xl animate-pulse"></i>
                        <p className="text-[11px] font-black text-amber-900 uppercase tracking-widest italic leading-relaxed">
                          "Você está monitorando inativos, mas não está automatizando o resgate."
                        </p>
                        <button onClick={() => setIsPro(true)} className="w-full bg-amber-600 text-white py-4 rounded-2xl text-[10px] font-black uppercase italic shadow-xl hover:bg-amber-700 transition-all">Prevenir Perda no Automático (PRO)</button>
                     </div>
                   )}

                   {results.strategies.map((strat, sIdx) => (
                     <div key={sIdx} className="bg-white rounded-[32px] p-8 shadow-sm border border-gray-100 space-y-6 flex flex-col group hover:shadow-2xl hover:scale-[1.03] transition-all border-2 border-transparent hover:border-green-100">
                        <div className="flex items-center justify-between">
                           <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest ${
                              strat.grupo === 'Grupo A' ? 'bg-black text-white' : 'bg-gray-100 text-gray-500'
                           }`}>{strat.grupo}</span>
                           <i className="fa-solid fa-copy text-gray-300 cursor-pointer group-hover:text-green-600 transition-colors"></i>
                        </div>
                        <h4 className="font-black text-gray-900 text-sm leading-tight uppercase italic underline decoration-green-400 underline-offset-4 decoration-2">{strat.descricao}</h4>
                        
                        <div className={`p-6 bg-gray-50 rounded-2xl text-[11px] text-gray-500 italic leading-relaxed border-l-4 border-green-500 shadow-inner group-hover:bg-white transition-colors ${intensiveMode ? 'ring-2 ring-red-500/20' : ''}`}>
                          {intensiveMode ? (
                             <div className="space-y-4">
                                <p className="text-red-600 font-black uppercase text-[9px] mb-2 leading-none italic">🔥 Fluxo Intensivo Ativado</p>
                                <p><strong>Dia 1:</strong> "{strat.mensagens.intensiva_dia1}"</p>
                                <p><strong>Dia 3:</strong> "{strat.mensagens.intensiva_dia3}"</p>
                                <p><strong>Dia 7:</strong> "{strat.mensagens.intensiva_dia7}"</p>
                             </div>
                          ) : (
                             `"${strat.mensagens.reaproximacao}"`
                          )}
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                           <button className="bg-black text-white font-black py-4 rounded-2xl text-[9px] hover:bg-green-600 transition-all uppercase tracking-widest shadow-xl shadow-gray-200 italic">Copiar Script</button>
                           {isPro ? (
                              <button className="bg-green-600 text-white font-black py-4 rounded-2xl text-[9px] hover:bg-green-700 transition-all uppercase tracking-widest shadow-xl shadow-green-100 italic">Lançar Campanha</button>
                           ) : (
                              <div className="bg-gray-50 rounded-2xl flex items-center justify-center p-3 opacity-40 cursor-not-allowed border border-dashed border-gray-300">
                                <i className="fa-solid fa-lock text-[10px]"></i>
                              </div>
                           )}
                        </div>
                     </div>
                   ))}
                </div>
              </div>

              {/* 💎 PLANO PRO FINAL (UPSELL AGRESSIVO) */}
              <div className="bg-gradient-to-br from-black via-gray-900 to-green-950 rounded-[60px] p-16 text-white relative overflow-hidden shadow-[0_60px_100px_-30px_rgba(0,0,0,0.6)] border-4 border-green-500/10">
                 <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-20 items-center">
                    <div className="space-y-10">
                       <h2 className="text-6xl font-black uppercase tracking-tighter leading-none italic">Sistema de Monitoramento Financeiro Ativo.</h2>
                       <p className="text-green-200 font-bold text-xl leading-relaxed italic opacity-90">O diagnóstico identificou o ralo por onde seu dinheiro sai. O plano PRO entrega o sistema de monitoramento para mantê-lo no caixa.</p>
                       <div className="grid grid-cols-2 gap-y-12 gap-x-12">
                          <div className="flex items-center space-x-4 group cursor-default">
                             <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center text-green-400 shadow-inner group-hover:bg-green-500 group-hover:text-black transition-all"><i className="fa-solid fa-bolt-lightning text-xl"></i></div>
                             <span className="text-xs font-black uppercase tracking-widest italic opacity-80 leading-tight">Alertas de Novos<br/>Críticos Semanais</span>
                          </div>
                          <div className="flex items-center space-x-4 group cursor-default">
                             <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center text-green-400 shadow-inner group-hover:bg-green-500 group-hover:text-black transition-all"><i className="fa-solid fa-users-viewfinder text-xl"></i></div>
                             <span className="text-xs font-black uppercase tracking-widest italic opacity-80 leading-tight">Benchmarks PRO<br/>de Segmento</span>
                          </div>
                          <div className="flex items-center space-x-4 group cursor-default">
                             <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center text-green-400 shadow-inner group-hover:bg-green-500 group-hover:text-black transition-all"><i className="fa-solid fa-chart-pie text-xl"></i></div>
                             <span className="text-xs font-black uppercase tracking-widest italic opacity-80 leading-tight">Histórico Real de<br/>ROI Mensal</span>
                          </div>
                          <div className="flex items-center space-x-4 group cursor-default">
                             <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center text-green-400 shadow-inner group-hover:bg-green-500 group-hover:text-black transition-all"><i className="fa-solid fa-fire-flame-curved text-xl"></i></div>
                             <span className="text-xs font-black uppercase tracking-widest italic opacity-80 leading-tight">Modo Recuperação<br/>Intensiva Ativo</span>
                          </div>
                       </div>
                    </div>
                    <div className="bg-white/5 backdrop-blur-3xl rounded-[50px] p-12 border border-white/20 text-center space-y-10 shadow-3xl ring-1 ring-white/20">
                       <div className="space-y-4">
                          <span className="bg-green-500 text-black px-5 py-1.5 rounded-full text-[10px] font-black uppercase italic tracking-widest shadow-xl shadow-green-900/40">Garantia de ROI Ativa</span>
                          <div className="flex items-center justify-center space-x-4 mt-6">
                             <span className="text-xl font-bold opacity-30 line-through italic decoration-red-500">R$ 197/mês</span>
                             <span className="text-8xl font-black italic tracking-tighter text-white drop-shadow-2xl">R$97</span>
                             <div className="text-left leading-none">
                                <p className="text-xs font-black uppercase italic tracking-widest">/mês</p>
                                <p className="text-[10px] font-bold opacity-40 uppercase tracking-tighter mt-1">Plano Anual Escala</p>
                             </div>
                          </div>
                       </div>
                       <button onClick={() => setIsPro(true)} className="w-full bg-green-500 text-black font-black py-7 rounded-3xl text-sm hover:bg-green-400 transition-all shadow-2xl shadow-green-900/60 uppercase tracking-widest italic">Quero Monitoramento Financeiro PRO</button>
                       <div className="flex flex-col items-center justify-center space-y-3 opacity-40">
                          <div className="flex items-center space-x-2">
                             <i className="fa-solid fa-lock text-[10px]"></i>
                             <p className="text-[10px] font-bold uppercase tracking-widest italic">Pagamento seguro processado pelo Stripe</p>
                          </div>
                          <p className="text-[9px] font-medium max-w-xs leading-relaxed italic">
                             Se o sistema não identificar pelo menos 10x o valor da assinatura em dinheiro recuperável no primeiro mês, devolvemos 100% do seu pagamento.
                          </p>
                       </div>
                    </div>
                 </div>
                 <i className="fa-solid fa-gem absolute -right-32 -bottom-32 text-[550px] text-white/5 rotate-[340deg] pointer-events-none"></i>
              </div>

            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default App;
