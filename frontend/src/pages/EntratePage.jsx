import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Plus, Trash2, Edit2, TrendingUp, Filter, X } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../components/ui/dialog";
import { toast } from "sonner";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import { v4 as uuidv4 } from "uuid";

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR"
  }).format(amount || 0);
};

export default function EntratePage({ data, updateData, deleteItemAndSync, syncing }) {
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [filterMonth, setFilterMonth] = useState("");
  const [filterYear, setFilterYear] = useState("");
  
  const [formData, setFormData] = useState({
    data: format(new Date(), "yyyy-MM-dd"),
    categoria: "",
    importo: "",
    descrizione: "",
    note: ""
  });

  // Filter and calculate totals
  const { filteredEntrate, totaleFiltrato, totaleMese } = useMemo(() => {
    let filtered = [...data.entrate];
    
    if (filterYear) {
      filtered = filtered.filter(e => new Date(e.data).getFullYear().toString() === filterYear);
    }
    
    if (filterMonth) {
      filtered = filtered.filter(e => (new Date(e.data).getMonth() + 1).toString() === filterMonth);
    }
    
    filtered.sort((a, b) => new Date(b.data) - new Date(a.data));
    
    const totale = filtered.reduce((sum, e) => sum + (parseFloat(e.importo) || 0), 0);
    
    return { 
      filteredEntrate: filtered, 
      totaleFiltrato: totale,
      totaleMese: totale 
    };
  }, [data.entrate, filterMonth, filterYear]);

  // Get unique years from data
  const availableYears = useMemo(() => {
    const years = new Set(data.entrate.map(e => new Date(e.data).getFullYear()));
    return Array.from(years).sort((a, b) => b - a);
  }, [data.entrate]);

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

  const resetForm = () => {
    setFormData({
      data: format(new Date(), "yyyy-MM-dd"),
      categoria: "",
      importo: "",
      descrizione: "",
      note: ""
    });
    setEditingItem(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.categoria || !formData.importo) {
      toast.error("Compila tutti i campi obbligatori");
      return;
    }

    const entrata = {
      id: editingItem?.id || uuidv4(),
      data: formData.data,
      categoria: formData.categoria,
      importo: parseFloat(formData.importo),
      descrizione: formData.descrizione,
      note: formData.note
    };

    let newEntrate;
    if (editingItem) {
      newEntrate = data.entrate.map(e => e.id === editingItem.id ? entrata : e);
      toast.success("Entrata modificata");
    } else {
      newEntrate = [...data.entrate, entrata];
      toast.success("Entrata aggiunta");
    }

    await updateData({ ...data, entrate: newEntrate });
    resetForm();
    setShowForm(false);
  };

  const handleEdit = (item) => {
    setFormData({
      data: item.data,
      categoria: item.categoria,
      importo: item.importo.toString(),
      descrizione: item.descrizione || "",
      note: item.note || ""
    });
    setEditingItem(item);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm("Sei sicuro di voler eliminare questa entrata?")) {
      await deleteItemAndSync("entrate", id);
    }
  };

  const clearFilters = () => {
    setFilterMonth("");
    setFilterYear("");
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-8" data-testid="entrate-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white font-['Outfit'] flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-500/20">
              <TrendingUp className="text-emerald-400" size={28} />
            </div>
            Entrate
          </h1>
          <p className="text-[#64748B] mt-1">Gestisci le tue entrate</p>
        </div>
        <Button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="btn-primary rounded-xl"
          data-testid="add-entrata-btn"
        >
          <Plus size={20} className="mr-2" />
          Aggiungi Entrata
        </Button>
      </div>

      {/* Filters */}
      <div className="filter-section">
        <div className="flex items-center gap-2 text-[#FFD700]">
          <Filter size={18} />
          <span className="text-sm font-medium">Filtri</span>
        </div>
        
        <div className="filter-group">
          <label>Mese</label>
          <Select value={filterMonth || "all"} onValueChange={(v) => setFilterMonth(v === "all" ? "" : v)}>
            <SelectTrigger className="w-40 input-dark" data-testid="filter-month">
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
            <SelectTrigger className="w-32 input-dark" data-testid="filter-year">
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
            {filterMonth || filterYear ? "Totale Filtrato" : "Totale Entrate"}
            {filterMonth && ` - ${months.find(m => m.value === filterMonth)?.label}`}
            {filterYear && ` ${filterYear}`}
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            {filteredEntrate.length} moviment{filteredEntrate.length === 1 ? 'o' : 'i'}
          </p>
        </div>
        <p className="total-value income" data-testid="total-entrate">
          {formatCurrency(totaleFiltrato)}
        </p>
      </div>

      {/* Entrate List */}
      <div className="glass-card card-income rounded-2xl overflow-hidden">
        {filteredEntrate.length === 0 ? (
          <div className="empty-state p-12">
            <TrendingUp size={48} className="mx-auto mb-4 text-emerald-400/30" />
            <p className="text-[#64748B]">Nessuna entrata registrata</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Categoria</th>
                  <th>Descrizione</th>
                  <th className="text-right">Importo</th>
                  <th className="text-center">Azioni</th>
                </tr>
              </thead>
              <tbody>
                {filteredEntrate.map((entrata, index) => (
                  <motion.tr
                    key={entrata.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03 }}
                  >
                    <td className="whitespace-nowrap">
                      {format(new Date(entrata.data), "dd/MM/yyyy")}
                    </td>
                    <td>
                      <span className="badge-income">{entrata.categoria}</span>
                    </td>
                    <td className="max-w-xs truncate">
                      {entrata.descrizione || "-"}
                    </td>
                    <td className="text-right font-semibold text-emerald-400">
                      +{formatCurrency(entrata.importo)}
                    </td>
                    <td>
                      <div className="flex justify-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(entrata)}
                          className="text-[#FFD700] hover:bg-[#FFD700]/10"
                          data-testid={`edit-entrata-${entrata.id}`}
                        >
                          <Edit2 size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(entrata.id)}
                          className="text-red-400 hover:bg-red-500/10"
                          data-testid={`delete-entrata-${entrata.id}`}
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

      {/* Add/Edit Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="bg-[#1A2626] border-[#FFD700]/20 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-['Outfit'] flex items-center gap-2">
              <TrendingUp className="text-emerald-400" size={24} />
              {editingItem ? "Modifica Entrata" : "Nuova Entrata"}
            </DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm text-[#94A3B8]">Data *</label>
              <Input
                type="date"
                value={formData.data}
                onChange={(e) => setFormData({ ...formData, data: e.target.value })}
                className="input-dark"
                data-testid="entrata-data"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-[#94A3B8]">Categoria *</label>
              <Select 
                value={formData.categoria} 
                onValueChange={(v) => setFormData({ ...formData, categoria: v })}
              >
                <SelectTrigger className="input-dark" data-testid="entrata-categoria">
                  <SelectValue placeholder="Seleziona categoria" />
                </SelectTrigger>
                <SelectContent>
                  {data.categorieEntrate.map(cat => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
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
                value={formData.importo}
                onChange={(e) => setFormData({ ...formData, importo: e.target.value })}
                className="input-dark"
                placeholder="0.00"
                data-testid="entrata-importo"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-[#94A3B8]">Descrizione</label>
              <Input
                type="text"
                value={formData.descrizione}
                onChange={(e) => setFormData({ ...formData, descrizione: e.target.value })}
                className="input-dark"
                placeholder="Descrizione opzionale"
                data-testid="entrata-descrizione"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-[#94A3B8]">Note</label>
              <Input
                type="text"
                value={formData.note}
                onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                className="input-dark"
                placeholder="Note aggiuntive"
                data-testid="entrata-note"
              />
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setShowForm(false)}
                className="text-[#94A3B8]"
              >
                Annulla
              </Button>
              <Button
                type="submit"
                className="btn-primary"
                disabled={syncing}
                data-testid="save-entrata-btn"
              >
                {syncing ? "Salvataggio..." : editingItem ? "Salva Modifiche" : "Aggiungi"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
