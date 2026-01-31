import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Download, Upload, Trash2, RefreshCw, Cloud, Database, AlertTriangle, Check } from "lucide-react";
import { Button } from "../components/ui/button";
import { toast } from "sonner";
import { format } from "date-fns";
import { it } from "date-fns/locale";

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR"
  }).format(amount || 0);
};

export default function ExportPage({ data, updateData, downloadData, uploadData, syncing, lastSync }) {
  const [importing, setImporting] = useState(false);

  // Statistics
  const stats = useMemo(() => {
    const totalEntrate = data.entrate.reduce((sum, e) => sum + (parseFloat(e.importo) || 0), 0);
    const totalSpese = data.spese.reduce((sum, s) => sum + (parseFloat(s.importo) || 0), 0);
    const totalRisparmi = data.risparmi.reduce((sum, r) => sum + (parseFloat(r.importo) || 0), 0);
    
    return {
      numEntrate: data.entrate.length,
      numSpese: data.spese.length,
      numRisparmi: data.risparmi.length,
      numObiettivi: data.obiettivi.length,
      numBollette: data.bollette.length,
      numNote: data.note.length,
      totalEntrate,
      totalSpese,
      totalRisparmi,
      saldo: totalEntrate - totalSpese - totalRisparmi
    };
  }, [data]);

  const handleExport = () => {
    const exportData = {
      timestamp: Date.now(),
      exportDate: new Date().toISOString(),
      data: data
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bilancio_${format(new Date(), "yyyy-MM-dd_HH-mm")}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast.success("Dati esportati con successo");
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    try {
      const text = await file.text();
      const imported = JSON.parse(text);
      
      if (imported.data) {
        await updateData(imported.data);
        toast.success("Dati importati con successo");
      } else {
        toast.error("Formato file non valido");
      }
    } catch (error) {
      toast.error("Errore durante l'importazione");
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  const handleDeleteAll = async () => {
    if (!window.confirm("Sei sicuro di voler cancellare TUTTI i dati? Questa azione è irreversibile!")) {
      return;
    }
    if (!window.confirm("Confermi di voler procedere? Tutti i dati verranno persi.")) {
      return;
    }

    const emptyData = {
      entrate: [],
      spese: [],
      risparmi: [],
      obiettivi: [],
      bollette: [],
      note: [],
      categorieEntrate: ["Stipendio", "Bonus", "Freelance", "Investimenti", "Rimborsi", "Altro"],
      categorieSpese: ["Alimentari", "Trasporti", "Bollette", "Abbonamenti", "Salute", "Svago", "Shopping", "Casa", "Altro"]
    };

    await updateData(emptyData);
    toast.success("Tutti i dati sono stati cancellati");
  };

  const handleManualSync = async () => {
    await uploadData();
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-8" data-testid="export-page">
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-white font-['Outfit'] flex items-center gap-3">
          <div className="p-2 rounded-xl bg-[#FFD700]/20">
            <Download className="text-[#FFD700]" size={28} />
          </div>
          Esporta e Gestisci Dati
        </h1>
        <p className="text-[#64748B] mt-1">Backup, importazione e sincronizzazione</p>
      </div>

      {/* Cloud Sync Section */}
      <div className="glass-card p-6 rounded-2xl">
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Cloud className="text-[#FFD700]" size={20} />
          Sincronizzazione Google Sheets
        </h2>
        
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 mb-4">
          <div className="flex items-center gap-2 text-emerald-400 mb-2">
            <Check size={18} />
            <span className="font-medium">Connesso</span>
          </div>
          <p className="text-sm text-[#94A3B8]">
            I tuoi dati vengono sincronizzati automaticamente con Google Sheets.
            La cancellazione avviene solo quando elimini manualmente un elemento dall'app.
          </p>
          {lastSync && (
            <p className="text-xs text-[#64748B] mt-2">
              Ultima sincronizzazione: {format(lastSync, "dd MMMM yyyy, HH:mm", { locale: it })}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <Button
            onClick={downloadData}
            disabled={syncing}
            className="btn-secondary"
            data-testid="download-cloud-btn"
          >
            <Download size={18} className="mr-2" />
            Scarica da Cloud
          </Button>
          <Button
            onClick={handleManualSync}
            disabled={syncing}
            className="btn-primary"
            data-testid="upload-cloud-btn"
          >
            <RefreshCw size={18} className={`mr-2 ${syncing ? 'animate-spin' : ''}`} />
            Sincronizza Ora
          </Button>
        </div>
      </div>

      {/* Local Backup Section */}
      <div className="glass-card p-6 rounded-2xl">
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Database className="text-indigo-400" size={20} />
          Backup Locale
        </h2>
        
        <p className="text-sm text-[#94A3B8] mb-4">
          Esporta i tuoi dati in un file JSON che puoi conservare come backup o importare su un altro dispositivo.
        </p>

        <div className="flex flex-wrap gap-3">
          <Button
            onClick={handleExport}
            className="btn-primary"
            data-testid="export-btn"
          >
            <Download size={18} className="mr-2" />
            Esporta JSON
          </Button>
          
          <label>
            <Button
              as="span"
              className="btn-secondary cursor-pointer"
              disabled={importing}
            >
              <Upload size={18} className="mr-2" />
              {importing ? "Importando..." : "Importa JSON"}
            </Button>
            <input
              type="file"
              accept=".json"
              onChange={handleImport}
              className="hidden"
              data-testid="import-input"
            />
          </label>
        </div>
      </div>

      {/* Statistics */}
      <div className="glass-card p-6 rounded-2xl">
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Database className="text-[#FFD700]" size={20} />
          Statistiche Dati
        </h2>
        
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center p-4 bg-[#0F1717]/50 rounded-xl"
          >
            <p className="text-2xl font-bold text-emerald-400">{stats.numEntrate}</p>
            <p className="text-xs text-[#64748B]">Entrate</p>
          </motion.div>
          
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="text-center p-4 bg-[#0F1717]/50 rounded-xl"
          >
            <p className="text-2xl font-bold text-red-400">{stats.numSpese}</p>
            <p className="text-xs text-[#64748B]">Spese</p>
          </motion.div>
          
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-center p-4 bg-[#0F1717]/50 rounded-xl"
          >
            <p className="text-2xl font-bold text-indigo-400">{stats.numRisparmi}</p>
            <p className="text-xs text-[#64748B]">Risparmi</p>
          </motion.div>
          
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="text-center p-4 bg-[#0F1717]/50 rounded-xl"
          >
            <p className="text-2xl font-bold text-indigo-400">{stats.numObiettivi}</p>
            <p className="text-xs text-[#64748B]">Obiettivi</p>
          </motion.div>
          
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-center p-4 bg-[#0F1717]/50 rounded-xl"
          >
            <p className="text-2xl font-bold text-amber-400">{stats.numBollette}</p>
            <p className="text-xs text-[#64748B]">Bollette</p>
          </motion.div>
          
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="text-center p-4 bg-[#0F1717]/50 rounded-xl"
          >
            <p className="text-2xl font-bold text-purple-400">{stats.numNote}</p>
            <p className="text-xs text-[#64748B]">Note</p>
          </motion.div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
          <div className="p-4 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
            <p className="text-xs text-[#64748B] mb-1">Totale Entrate</p>
            <p className="text-lg font-bold text-emerald-400">{formatCurrency(stats.totalEntrate)}</p>
          </div>
          <div className="p-4 bg-red-500/10 rounded-xl border border-red-500/20">
            <p className="text-xs text-[#64748B] mb-1">Totale Spese</p>
            <p className="text-lg font-bold text-red-400">{formatCurrency(stats.totalSpese)}</p>
          </div>
          <div className="p-4 bg-indigo-500/10 rounded-xl border border-indigo-500/20">
            <p className="text-xs text-[#64748B] mb-1">Totale Risparmi</p>
            <p className="text-lg font-bold text-indigo-400">{formatCurrency(stats.totalRisparmi)}</p>
          </div>
          <div className={`p-4 rounded-xl border ${
            stats.saldo >= 0 
              ? 'bg-[#FFD700]/10 border-[#FFD700]/20' 
              : 'bg-red-500/10 border-red-500/20'
          }`}>
            <p className="text-xs text-[#64748B] mb-1">Saldo</p>
            <p className={`text-lg font-bold ${stats.saldo >= 0 ? 'text-[#FFD700]' : 'text-red-400'}`}>
              {formatCurrency(stats.saldo)}
            </p>
          </div>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="glass-card p-6 rounded-2xl border border-red-500/30">
        <h2 className="text-lg font-semibold text-red-400 mb-4 flex items-center gap-2">
          <AlertTriangle size={20} />
          Zona Pericolosa
        </h2>
        
        <p className="text-sm text-[#94A3B8] mb-4">
          Attenzione: questa azione cancellerà tutti i dati sia localmente che su Google Sheets. 
          Non sarà possibile recuperarli.
        </p>

        <Button
          onClick={handleDeleteAll}
          variant="destructive"
          className="bg-red-600 hover:bg-red-700"
          data-testid="delete-all-btn"
        >
          <Trash2 size={18} className="mr-2" />
          Cancella Tutti i Dati
        </Button>
      </div>

      {/* Footer */}
      <div className="glass-card p-4 rounded-2xl text-center bg-gradient-to-r from-[#FFD700]/10 to-[#2F4F4F]/30">
        <p className="text-sm text-[#94A3B8]">
          © 2025 <span className="text-[#FFD700] font-semibold">Arasay Sosa Dixon</span> - Gestione Bilancio Personale
        </p>
      </div>
    </div>
  );
}
