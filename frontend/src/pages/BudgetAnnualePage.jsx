import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Calendar, TrendingUp, TrendingDown, PiggyBank, Wallet } from "lucide-react";
import { Input } from "../components/ui/input";
import { format } from "date-fns";
import { it } from "date-fns/locale";

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR"
  }).format(amount || 0);
};

export default function BudgetAnnualePage({ data }) {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);

  const monthNames = [
    "Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno",
    "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"
  ];

  const yearlyData = useMemo(() => {
    // Filter data by selected year
    const yearEntrate = data.entrate.filter(e => new Date(e.data).getFullYear() === selectedYear);
    const yearSpese = data.spese.filter(s => new Date(s.data).getFullYear() === selectedYear);
    const yearRisparmi = data.risparmi.filter(r => new Date(r.data).getFullYear() === selectedYear);

    const totalEntrate = yearEntrate.reduce((sum, e) => sum + (parseFloat(e.importo) || 0), 0);
    const totalSpese = yearSpese.reduce((sum, s) => sum + (parseFloat(s.importo) || 0), 0);
    const totalRisparmi = yearRisparmi.reduce((sum, r) => sum + (parseFloat(r.importo) || 0), 0);
    const saldo = totalEntrate - totalSpese - totalRisparmi;

    // Monthly breakdown
    const monthlyData = monthNames.map((name, index) => {
      const monthEntrate = yearEntrate
        .filter(e => new Date(e.data).getMonth() === index)
        .reduce((sum, e) => sum + (parseFloat(e.importo) || 0), 0);
      
      const monthSpese = yearSpese
        .filter(s => new Date(s.data).getMonth() === index)
        .reduce((sum, s) => sum + (parseFloat(s.importo) || 0), 0);
      
      const monthRisparmi = yearRisparmi
        .filter(r => new Date(r.data).getMonth() === index)
        .reduce((sum, r) => sum + (parseFloat(r.importo) || 0), 0);
      
      const monthSaldo = monthEntrate - monthSpese - monthRisparmi;

      return {
        month: name,
        entrate: monthEntrate,
        spese: monthSpese,
        risparmi: monthRisparmi,
        saldo: monthSaldo
      };
    });

    return {
      totalEntrate,
      totalSpese,
      totalRisparmi,
      saldo,
      monthlyData
    };
  }, [data, selectedYear, monthNames]);

  const cards = [
    {
      title: "Entrate Annuali",
      value: yearlyData.totalEntrate,
      icon: TrendingUp,
      colorClass: "card-income",
      valueColor: "text-emerald-400",
      iconBg: "bg-emerald-500/20",
      iconColor: "text-emerald-400"
    },
    {
      title: "Spese Annuali",
      value: yearlyData.totalSpese,
      icon: TrendingDown,
      colorClass: "card-expense",
      valueColor: "text-red-400",
      iconBg: "bg-red-500/20",
      iconColor: "text-red-400"
    },
    {
      title: "Risparmi Annuali",
      value: yearlyData.totalRisparmi,
      icon: PiggyBank,
      colorClass: "card-savings",
      valueColor: "text-indigo-400",
      iconBg: "bg-indigo-500/20",
      iconColor: "text-indigo-400"
    },
    {
      title: "Saldo Annuale",
      value: yearlyData.saldo,
      icon: Wallet,
      colorClass: "",
      valueColor: yearlyData.saldo >= 0 ? "text-[#FFD700]" : "text-red-400",
      iconBg: "bg-[#FFD700]/20",
      iconColor: "text-[#FFD700]"
    }
  ];

  return (
    <div className="space-y-6 pb-20 lg:pb-8" data-testid="budget-annuale-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white font-['Outfit'] flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#FFD700]/20">
              <Calendar className="text-[#FFD700]" size={28} />
            </div>
            Budget Annuale
          </h1>
          <p className="text-[#64748B] mt-1">Panoramica delle tue finanze annuali</p>
        </div>
        
        <div className="flex items-center gap-3">
          <label className="text-sm text-[#94A3B8]">Anno:</label>
          <Input
            type="number"
            min="2020"
            max="2100"
            value={selectedYear}
            onChange={(e) => setSelectedYear(parseInt(e.target.value) || currentYear)}
            className="input-dark w-28"
            data-testid="year-selector"
          />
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
          >
            <div className="flex items-start justify-between mb-4">
              <div className={`p-3 rounded-xl ${card.iconBg}`}>
                <card.icon className={card.iconColor} size={24} />
              </div>
            </div>
            <h3 className="text-sm text-[#94A3B8] mb-1">{card.title}</h3>
            <p className={`text-2xl lg:text-3xl font-bold ${card.valueColor}`}>
              {formatCurrency(card.value)}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Monthly Breakdown */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-[#FFD700]/15">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <Calendar className="text-[#FFD700]" size={20} />
            Dettaglio Mensile - {selectedYear}
          </h2>
        </div>
        
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Mese</th>
                <th className="text-right">Entrate</th>
                <th className="text-right">Spese</th>
                <th className="text-right">Risparmi</th>
                <th className="text-right">Saldo</th>
              </tr>
            </thead>
            <tbody>
              {yearlyData.monthlyData.map((month, index) => (
                <motion.tr
                  key={month.month}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.03 }}
                  className={month.entrate === 0 && month.spese === 0 ? 'opacity-50' : ''}
                >
                  <td className="font-medium">{month.month}</td>
                  <td className="text-right text-emerald-400">
                    {month.entrate > 0 ? `+${formatCurrency(month.entrate)}` : '-'}
                  </td>
                  <td className="text-right text-red-400">
                    {month.spese > 0 ? `-${formatCurrency(month.spese)}` : '-'}
                  </td>
                  <td className="text-right text-indigo-400">
                    {month.risparmi > 0 ? formatCurrency(month.risparmi) : '-'}
                  </td>
                  <td className={`text-right font-semibold ${
                    month.saldo > 0 ? 'text-emerald-400' : 
                    month.saldo < 0 ? 'text-red-400' : 'text-[#64748B]'
                  }`}>
                    {month.entrate === 0 && month.spese === 0 ? '-' : formatCurrency(month.saldo)}
                  </td>
                </motion.tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-[#FFD700]/10 font-semibold">
                <td className="text-[#FFD700]">TOTALE</td>
                <td className="text-right text-emerald-400">
                  +{formatCurrency(yearlyData.totalEntrate)}
                </td>
                <td className="text-right text-red-400">
                  -{formatCurrency(yearlyData.totalSpese)}
                </td>
                <td className="text-right text-indigo-400">
                  {formatCurrency(yearlyData.totalRisparmi)}
                </td>
                <td className={`text-right ${
                  yearlyData.saldo >= 0 ? 'text-[#FFD700]' : 'text-red-400'
                }`}>
                  {formatCurrency(yearlyData.saldo)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
