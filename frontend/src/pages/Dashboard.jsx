import { useMemo } from "react";
import { motion } from "framer-motion";
import {
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Wallet,
  RefreshCw,
  Calendar,
  ArrowUpRight,
  ArrowDownRight
} from "lucide-react";
import { Button } from "../components/ui/button";
import { format } from "date-fns";
import { it } from "date-fns/locale";

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR"
  }).format(amount || 0);
};

export default function Dashboard({ data, loading, syncing, lastSync, downloadData }) {
  // Calculate totals
  const totals = useMemo(() => {
    const totalEntrate = data.entrate.reduce((sum, e) => sum + (parseFloat(e.importo) || 0), 0);
    const totalSpese = data.spese.reduce((sum, s) => sum + (parseFloat(s.importo) || 0), 0);
    const totalRisparmi = data.risparmi.reduce((sum, r) => sum + (parseFloat(r.importo) || 0), 0);
    const saldo = totalEntrate - totalSpese - totalRisparmi;
    
    return { totalEntrate, totalSpese, totalRisparmi, saldo };
  }, [data]);

  // Get current month totals
  const currentMonthTotals = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    const monthEntrate = data.entrate
      .filter(e => {
        const d = new Date(e.data);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
      })
      .reduce((sum, e) => sum + (parseFloat(e.importo) || 0), 0);
    
    const monthSpese = data.spese
      .filter(s => {
        const d = new Date(s.data);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
      })
      .reduce((sum, s) => sum + (parseFloat(s.importo) || 0), 0);
    
    return { monthEntrate, monthSpese };
  }, [data]);

  // Recent movements
  const recentMovements = useMemo(() => {
    const allMovements = [
      ...data.entrate.map(e => ({ ...e, type: 'entrata' })),
      ...data.spese.map(s => ({ ...s, type: 'spesa' })),
      ...data.risparmi.map(r => ({ ...r, type: 'risparmio' }))
    ];
    
    return allMovements
      .sort((a, b) => new Date(b.data) - new Date(a.data))
      .slice(0, 10);
  }, [data]);

  // Upcoming bills
  const upcomingBills = useMemo(() => {
    const now = new Date();
    const thirtyDaysLater = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    
    return data.bollette
      .filter(b => {
        if (b.pagata) return false;
        const scadenza = new Date(b.scadenza);
        return scadenza >= now && scadenza <= thirtyDaysLater;
      })
      .sort((a, b) => new Date(a.scadenza) - new Date(b.scadenza))
      .slice(0, 5);
  }, [data]);

  const cards = [
    {
      title: "Entrate Totali",
      value: totals.totalEntrate,
      monthValue: currentMonthTotals.monthEntrate,
      icon: TrendingUp,
      colorClass: "card-income",
      valueColor: "text-emerald-400",
      iconBg: "bg-emerald-500/20",
      iconColor: "text-emerald-400"
    },
    {
      title: "Spese Totali",
      value: totals.totalSpese,
      monthValue: currentMonthTotals.monthSpese,
      icon: TrendingDown,
      colorClass: "card-expense",
      valueColor: "text-red-400",
      iconBg: "bg-red-500/20",
      iconColor: "text-red-400"
    },
    {
      title: "Risparmi Totali",
      value: totals.totalRisparmi,
      icon: PiggyBank,
      colorClass: "card-savings",
      valueColor: "text-indigo-400",
      iconBg: "bg-indigo-500/20",
      iconColor: "text-indigo-400"
    },
    {
      title: "Saldo Disponibile",
      value: totals.saldo,
      icon: Wallet,
      colorClass: "",
      valueColor: totals.saldo >= 0 ? "text-[#FFD700]" : "text-red-400",
      iconBg: "bg-[#FFD700]/20",
      iconColor: "text-[#FFD700]"
    }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 border-4 border-[#FFD700] border-t-transparent rounded-full"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 lg:space-y-8 pb-20 lg:pb-8" data-testid="dashboard">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white font-['Outfit']">
            Dashboard
          </h1>
          <p className="text-[#64748B] mt-1">
            Panoramica delle tue finanze personali
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-xs text-[#64748B]">
            {lastSync && (
              <span>Ultimo sync: {format(lastSync, "HH:mm", { locale: it })}</span>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={downloadData}
            disabled={syncing}
            className="text-[#FFD700] hover:bg-[#FFD700]/10"
            data-testid="sync-btn"
          >
            <RefreshCw size={18} className={syncing ? "animate-spin" : ""} />
            <span className="ml-2 hidden sm:inline">Sincronizza</span>
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        {cards.map((card, index) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className={`glass-card ${card.colorClass} p-6 rounded-2xl`}
            data-testid={`card-${card.title.toLowerCase().replace(/\s/g, '-')}`}
          >
            <div className="flex items-start justify-between mb-4">
              <div className={`p-3 rounded-xl ${card.iconBg}`}>
                <card.icon className={card.iconColor} size={24} />
              </div>
              {card.monthValue !== undefined && (
                <div className="text-right">
                  <p className="text-xs text-[#64748B]">Questo mese</p>
                  <p className={`text-sm font-semibold ${card.valueColor}`}>
                    {formatCurrency(card.monthValue)}
                  </p>
                </div>
              )}
            </div>
            <h3 className="text-sm text-[#94A3B8] mb-1">{card.title}</h3>
            <p className={`text-2xl lg:text-3xl font-bold ${card.valueColor}`}>
              {formatCurrency(card.value)}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Movements */}
        <div className="lg:col-span-2 glass-card p-6 rounded-2xl">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Calendar className="text-[#FFD700]" size={20} />
            Ultimi Movimenti
          </h2>
          {recentMovements.length === 0 ? (
            <div className="empty-state">
              <p>Nessun movimento registrato</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentMovements.map((mov, index) => (
                <motion.div
                  key={mov.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#0F1717]/50 hover:bg-[#0F1717] transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${
                      mov.type === 'entrata' ? 'bg-emerald-500/20' :
                      mov.type === 'spesa' ? 'bg-red-500/20' : 'bg-indigo-500/20'
                    }`}>
                      {mov.type === 'entrata' ? (
                        <ArrowUpRight className="text-emerald-400" size={18} />
                      ) : mov.type === 'spesa' ? (
                        <ArrowDownRight className="text-red-400" size={18} />
                      ) : (
                        <PiggyBank className="text-indigo-400" size={18} />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">
                        {mov.descrizione || mov.categoria || mov.obiettivo || 'Movimento'}
                      </p>
                      <p className="text-xs text-[#64748B]">
                        {format(new Date(mov.data), "dd MMM yyyy", { locale: it })}
                      </p>
                    </div>
                  </div>
                  <p className={`font-semibold ${
                    mov.type === 'entrata' ? 'text-emerald-400' :
                    mov.type === 'spesa' ? 'text-red-400' : 'text-indigo-400'
                  }`}>
                    {mov.type === 'entrata' ? '+' : '-'}{formatCurrency(mov.importo)}
                  </p>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Bills */}
        <div className="glass-card card-bills p-6 rounded-2xl">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Calendar className="text-amber-400" size={20} />
            Prossime Scadenze
          </h2>
          {upcomingBills.length === 0 ? (
            <div className="empty-state">
              <p className="text-[#64748B]">Nessuna scadenza imminente</p>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingBills.map((bill, index) => {
                const daysUntil = Math.ceil(
                  (new Date(bill.scadenza) - new Date()) / (1000 * 60 * 60 * 24)
                );
                const isUrgent = daysUntil <= 7;
                const isCritical = daysUntil <= 3;

                return (
                  <motion.div
                    key={bill.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className={`p-3 rounded-xl bg-[#0F1717]/50 border-l-4 ${
                      isCritical ? 'border-red-500' :
                      isUrgent ? 'border-amber-500' : 'border-[#FFD700]/30'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-white">{bill.nome}</p>
                        <p className="text-xs text-[#64748B]">
                          {format(new Date(bill.scadenza), "dd MMM yyyy", { locale: it })}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-amber-400">
                          {formatCurrency(bill.importo)}
                        </p>
                        <p className={`text-xs ${
                          isCritical ? 'text-red-400' :
                          isUrgent ? 'text-amber-400' : 'text-[#64748B]'
                        }`}>
                          {daysUntil === 0 ? 'Oggi!' :
                           daysUntil === 1 ? 'Domani' :
                           `${daysUntil} giorni`}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Savings Goals */}
      {data.obiettivi.length > 0 && (
        <div className="glass-card card-savings p-6 rounded-2xl">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <PiggyBank className="text-indigo-400" size={20} />
            Obiettivi di Risparmio
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.obiettivi.map((obj) => {
              const progress = obj.importoObiettivo > 0 
                ? (obj.importoCorrente / obj.importoObiettivo) * 100 
                : 0;
              
              return (
                <div key={obj.id} className="p-4 rounded-xl bg-[#0F1717]/50">
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="font-medium text-white">{obj.nome}</h3>
                    <span className="text-xs text-indigo-400">
                      {progress.toFixed(0)}%
                    </span>
                  </div>
                  <div className="progress-bar h-2 mb-2">
                    <div 
                      className="progress-fill bg-indigo-500"
                      style={{ width: `${Math.min(progress, 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-[#64748B]">
                    <span>{formatCurrency(obj.importoCorrente)}</span>
                    <span>{formatCurrency(obj.importoObiettivo)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
