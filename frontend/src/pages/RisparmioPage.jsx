import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Plus, Trash2, Edit2, PiggyBank, Target, Filter, X } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../components/ui/dialog";
import { toast } from "sonner";
import { format } from "date-fns";
import { v4 as uuidv4 } from "uuid";

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR"
  }).format(amount || 0);
};

export default function RisparmioPage({ data, updateData, deleteItemAndSync, syncing }) {
  const [showObiettivoForm, setShowObiettivoForm] = useState(false);
  const [showRisparmioForm, setShowRisparmioForm] = useState(false);
  const [editingObiettivo, setEditingObiettivo] = useState(null);
  const [editingRisparmio, setEditingRisparmio] = useState(null);
  const [filterMonth, setFilterMonth] = useState("");
  const [filterYear, setFilterYear] = useState("");
  
  const [obiettivoForm, setObiettivoForm] = useState({
    nome: "",
    importoObiettivo: ""
  });

  const [risparmioForm, setRisparmioForm] = useState({
    data: format(new Date(), "yyyy-MM-dd"),
    obiettivo: "",
    importo: "",
    descrizione: ""
  });

  const { filteredRisparmi, totaleFiltrato } = useMemo(() => {
    let filtered = [...data.risparmi];
    
    if (filterYear) {
      filtered = filtered.filter(r => new Date(r.data).getFullYear().toString() === filterYear);
    }
    
    if (filterMonth) {
      filtered = filtered.filter(r => (new Date(r.data).getMonth() + 1).toString() === filterMonth);
    }
    
    filtered.sort((a, b) => new Date(b.data) - new Date(a.data));
    const totale = filtered.reduce((sum, r) => sum + (parseFloat(r.importo) || 0), 0);
    
    return { filteredRisparmi: filtered, totaleFiltrato: totale };
  }, [data.risparmi, filterMonth, filterYear]);

  const availableYears = useMemo(() => {
    const years = new Set(data.risparmi.map(r => new Date(r.data).getFullYear()));
    return Array.from(years).sort((a, b) => b - a);
  }, [data.risparmi]);

  const months = [
    { value: "1", label: "Gennaio" },
    { value: "2", label: "Febbraio" },
    { value: "3", label: "Marzo" },
    { value: "4", label: "Aprile" },
    { value: "5", label: "Maggio" },
    { value: "6", label: "Giugno" },
    { value: "7", label: "Luglio" },
    { value: "8", label: "Agosto" },
    { value: "9", label: "Settembre" },
    { value: "10", label: "Ottobre" },
    { value: "11", label: "Novembre" },
    { value: "12", label: "Dicembre" }
  ];

  // Calculate totals per goal
  const obiettiviConTotali = useMemo(() => {
    return data.obiettivi.map(obj => {
      const totaleRisparmiato = data.risparmi
        .filter(r => r.obiettivo === obj.nome)
        .reduce((sum, r) => sum + (parseFloat(r.importo) || 0), 0);
      return {
        ...obj,
        importoCorrente: totaleRisparmiato
      };
    });
  }, [data.obiettivi, data.risparmi]);

  const handleObiettivoSubmit = async (e) => {
    e.preventDefault();
    
    if (!obiettivoForm.nome || !obiettivoForm.importoObiettivo) {
      toast.error("Compila tutti i campi");
      return;
    }

    const obiettivo = {
      id: editingObiettivo?.id || uuidv4(),
      nome: obiettivoForm.nome,
      importoObiettivo: parseFloat(obiettivoForm.importoObiettivo),
      importoCorrente: editingObiettivo?.importoCorrente || 0
    };

    let newObiettivi;
    if (editingObiettivo) {
      newObiettivi = data.obiettivi.map(o => o.id === editingObiettivo.id ? obiettivo : o);
      toast.success("Obiettivo modificato");
    } else {
      newObiettivi = [...data.obiettivi, obiettivo];
      toast.success("Obiettivo creato");
    }

    await updateData({ ...data, obiettivi: newObiettivi });
    setObiettivoForm({ nome: "", importoObiettivo: "" });
    setEditingObiettivo(null);
    setShowObiettivoForm(false);
  };

  const handleRisparmioSubmit = async (e) => {
    e.preventDefault();
    
    if (!risparmioForm.obiettivo || !risparmioForm.importo) {
      toast.error("Compila tutti i campi obbligatori");
      return;
    }

    const risparmio = {
      id: editingRisparmio?.id || uuidv4(),
      data: risparmioForm.data,
      obiettivo: risparmioForm.obiettivo,
      importo: parseFloat(risparmioForm.importo),
      descrizione: risparmioForm.descrizione
    };

    let newRisparmi;
    if (editingRisparmio) {
      newRisparmi = data.risparmi.map(r => r.id === editingRisparmio.id ? risparmio : r);
      toast.success("Risparmio modificato");
    } else {
      newRisparmi = [...data.risparmi, risparmio];
      toast.success("Risparmio aggiunto");
    }

    await updateData({ ...data, risparmi: newRisparmi });
    setRisparmioForm({ data: format(new Date(), "yyyy-MM-dd"), obiettivo: "", importo: "", descrizione: "" });
    setEditingRisparmio(null);
    setShowRisparmioForm(false);
  };

  const handleDeleteObiettivo = async (id) => {
    if (window.confirm("Sei sicuro? Verranno eliminati anche i risparmi associati.")) {
      const obiettivo = data.obiettivi.find(o => o.id === id);
      const newRisparmi = data.risparmi.filter(r => r.obiettivo !== obiettivo?.nome);
      const newObiettivi = data.obiettivi.filter(o => o.id !== id);
      await updateData({ ...data, obiettivi: newObiettivi, risparmi: newRisparmi });
      toast.success("Obiettivo eliminato");
    }
  };

  const handleDeleteRisparmio = async (id) => {
    if (window.confirm("Sei sicuro di voler eliminare questo risparmio?")) {
      await deleteItemAndSync("risparmi", id);
    }
  };

  const clearFilters = () => {
    setFilterMonth("");
    setFilterYear("");
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-8" data-testid="risparmio-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white font-['Outfit'] flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-500/20">
              <PiggyBank className="text-indigo-400" size={28} />
            </div>
            Risparmio
          </h1>
          <p className="text-[#64748B] mt-1">Gestisci i tuoi obiettivi di risparmio</p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => setShowObiettivoForm(true)}
            className="btn-secondary rounded-xl"
            data-testid="add-obiettivo-btn"
          >
            <Target size={20} className="mr-2" />
            Nuovo Obiettivo
          </Button>
          <Button
            onClick={() => setShowRisparmioForm(true)}
            className="btn-primary rounded-xl"
            data-testid="add-risparmio-btn"
          >
            <Plus size={20} className="mr-2" />
            Aggiungi Risparmio
          </Button>
        </div>
      </div>

      {/* Goals Section */}
      <div className="glass-card card-savings p-6 rounded-2xl">
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Target className="text-indigo-400" size={20} />
          I Miei Obiettivi
        </h2>
        
        {obiettiviConTotali.length === 0 ? (
          <div className="empty-state">
            <Target size={48} className="mx-auto mb-4 text-indigo-400/30" />
            <p className="text-[#64748B]">Nessun obiettivo creato</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {obiettiviConTotali.map((obj) => {
              const progress = obj.importoObiettivo > 0 
                ? (obj.importoCorrente / obj.importoObiettivo) * 100 
                : 0;
              const isCompleted = progress >= 100;

              return (
                <motion.div
                  key={obj.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className={`p-4 rounded-xl bg-[#0F1717]/50 border ${
                    isCompleted ? 'border-emerald-500/50' : 'border-indigo-500/20'
                  }`}
                >
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="font-semibold text-white">{obj.nome}</h3>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setObiettivoForm({ nome: obj.nome, importoObiettivo: obj.importoObiettivo.toString() });
                          setEditingObiettivo(obj);
                          setShowObiettivoForm(true);
                        }}
                        className="text-[#FFD700] hover:bg-[#FFD700]/10 h-8 w-8 p-0"
                      >
                        <Edit2 size={14} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteObiettivo(obj.id)}
                        className="text-red-400 hover:bg-red-500/10 h-8 w-8 p-0"
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </div>
                  
                  <div className="progress-bar h-3 mb-2">
                    <div 
                      className={`progress-fill ${isCompleted ? 'bg-emerald-500' : 'bg-indigo-500'}`}
                      style={{ width: `${Math.min(progress, 100)}%` }}
                    />
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-[#64748B]">
                      {formatCurrency(obj.importoCorrente)} / {formatCurrency(obj.importoObiettivo)}
                    </span>
                    <span className={`text-sm font-semibold ${
                      isCompleted ? 'text-emerald-400' : 'text-indigo-400'
                    }`}>
                      {progress.toFixed(0)}%
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="filter-section">
        <div className="flex items-center gap-2 text-[#FFD700]">
          <Filter size={18} />
          <span className="text-sm font-medium">Filtri Storico</span>
        </div>
        
        <div className="filter-group">
          <label>Mese</label>
          <Select value={filterMonth || "all"} onValueChange={(v) => setFilterMonth(v === "all" ? "" : v)}>
            <SelectTrigger className="w-40 input-dark">
              <SelectValue placeholder="Tutti" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tutti</SelectItem>
              {months.map(m => (
                <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="filter-group">
          <label>Anno</label>
          <Select value={filterYear || "all"} onValueChange={(v) => setFilterYear(v === "all" ? "" : v)}>
            <SelectTrigger className="w-32 input-dark">
              <SelectValue placeholder="Tutti" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tutti</SelectItem>
              {availableYears.map(y => (
                <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {(filterMonth || filterYear) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="text-[#64748B] hover:text-white"
          >
            <X size={16} className="mr-1" />
            Reset
          </Button>
        )}
      </div>

      {/* Total Display */}
      <div className="total-display">
        <div>
          <p className="total-label">
            {filterMonth || filterYear ? "Totale Filtrato" : "Totale Risparmi"}
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            {filteredRisparmi.length} moviment{filteredRisparmi.length === 1 ? 'o' : 'i'}
          </p>
        </div>
        <p className="total-value text-indigo-400" data-testid="total-risparmi">
          {formatCurrency(totaleFiltrato)}
        </p>
      </div>

      {/* Savings History */}
      <div className="glass-card card-savings rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-indigo-500/20">
          <h2 className="text-lg font-semibold text-white">Storico Risparmi</h2>
        </div>
        
        {filteredRisparmi.length === 0 ? (
          <div className="empty-state p-12">
            <PiggyBank size={48} className="mx-auto mb-4 text-indigo-400/30" />
            <p className="text-[#64748B]">Nessun risparmio registrato</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Obiettivo</th>
                  <th>Descrizione</th>
                  <th className="text-right">Importo</th>
                  <th className="text-center">Azioni</th>
                </tr>
              </thead>
              <tbody>
                {filteredRisparmi.map((risparmio, index) => (
                  <motion.tr
                    key={risparmio.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03 }}
                  >
                    <td className="whitespace-nowrap">
                      {format(new Date(risparmio.data), "dd/MM/yyyy")}
                    </td>
                    <td>
                      <span className="badge-savings">{risparmio.obiettivo}</span>
                    </td>
                    <td className="max-w-xs truncate">
                      {risparmio.descrizione || "-"}
                    </td>
                    <td className="text-right font-semibold text-indigo-400">
                      {formatCurrency(risparmio.importo)}
                    </td>
                    <td>
                      <div className="flex justify-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setRisparmioForm({
                              data: risparmio.data,
                              obiettivo: risparmio.obiettivo,
                              importo: risparmio.importo.toString(),
                              descrizione: risparmio.descrizione || ""
                            });
                            setEditingRisparmio(risparmio);
                            setShowRisparmioForm(true);
                          }}
                          className="text-[#FFD700] hover:bg-[#FFD700]/10"
                        >
                          <Edit2 size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteRisparmio(risparmio.id)}
                          className="text-red-400 hover:bg-red-500/10"
                        >
                          <Trash2 size={16} />
                        </Button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Obiettivo Dialog */}
      <Dialog open={showObiettivoForm} onOpenChange={setShowObiettivoForm}>
        <DialogContent className="bg-[#1A2626] border-[#FFD700]/20 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-['Outfit'] flex items-center gap-2">
              <Target className="text-indigo-400" size={24} />
              {editingObiettivo ? "Modifica Obiettivo" : "Nuovo Obiettivo"}
            </DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleObiettivoSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm text-[#94A3B8]">Nome Obiettivo *</label>
              <Input
                type="text"
                value={obiettivoForm.nome}
                onChange={(e) => setObiettivoForm({ ...obiettivoForm, nome: e.target.value })}
                className="input-dark"
                placeholder="Es: Vacanza, Auto, Emergenza"
                data-testid="obiettivo-nome"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-[#94A3B8]">Importo Obiettivo (€) *</label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={obiettivoForm.importoObiettivo}
                onChange={(e) => setObiettivoForm({ ...obiettivoForm, importoObiettivo: e.target.value })}
                className="input-dark"
                placeholder="0.00"
                data-testid="obiettivo-importo"
                required
              />
            </div>

            <DialogFooter className="gap-2">
              <Button type="button" variant="ghost" onClick={() => setShowObiettivoForm(false)} className="text-[#94A3B8]">
                Annulla
              </Button>
              <Button type="submit" className="btn-primary" disabled={syncing} data-testid="save-obiettivo-btn">
                {syncing ? "Salvataggio..." : editingObiettivo ? "Salva" : "Crea Obiettivo"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Risparmio Dialog */}
      <Dialog open={showRisparmioForm} onOpenChange={setShowRisparmioForm}>
        <DialogContent className="bg-[#1A2626] border-[#FFD700]/20 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-['Outfit'] flex items-center gap-2">
              <PiggyBank className="text-indigo-400" size={24} />
              {editingRisparmio ? "Modifica Risparmio" : "Aggiungi Risparmio"}
            </DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleRisparmioSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm text-[#94A3B8]">Data *</label>
              <Input
                type="date"
                value={risparmioForm.data}
                onChange={(e) => setRisparmioForm({ ...risparmioForm, data: e.target.value })}
                className="input-dark"
                data-testid="risparmio-data"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-[#94A3B8]">Obiettivo *</label>
              <Select 
                value={risparmioForm.obiettivo} 
                onValueChange={(v) => setRisparmioForm({ ...risparmioForm, obiettivo: v })}
              >
                <SelectTrigger className="input-dark" data-testid="risparmio-obiettivo">
                  <SelectValue placeholder="Seleziona obiettivo" />
                </SelectTrigger>
                <SelectContent>
                  {data.obiettivi.map(obj => (
                    <SelectItem key={obj.id} value={obj.nome}>{obj.nome}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm text-[#94A3B8]">Importo (€) *</label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={risparmioForm.importo}
                onChange={(e) => setRisparmioForm({ ...risparmioForm, importo: e.target.value })}
                className="input-dark"
                placeholder="0.00"
                data-testid="risparmio-importo"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-[#94A3B8]">Descrizione</label>
              <Input
                type="text"
                value={risparmioForm.descrizione}
                onChange={(e) => setRisparmioForm({ ...risparmioForm, descrizione: e.target.value })}
                className="input-dark"
                placeholder="Descrizione opzionale"
                data-testid="risparmio-descrizione"
              />
            </div>

            <DialogFooter className="gap-2">
              <Button type="button" variant="ghost" onClick={() => setShowRisparmioForm(false)} className="text-[#94A3B8]">
                Annulla
              </Button>
              <Button type="submit" className="btn-primary" disabled={syncing} data-testid="save-risparmio-btn">
                {syncing ? "Salvataggio..." : editingRisparmio ? "Salva" : "Aggiungi"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
