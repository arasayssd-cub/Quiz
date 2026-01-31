import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Plus, Trash2, Edit2, TrendingDown, Filter, X } from "lucide-react";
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

export default function SpesePage({ data, updateData, deleteItemAndSync, syncing }) {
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

  const { filteredSpese, totaleFiltrato } = useMemo(() => {
    let filtered = [...data.spese];
    
    if (filterYear) {
      filtered = filtered.filter(s => new Date(s.data).getFullYear().toString() === filterYear);
    }
    
    if (filterMonth) {
      filtered = filtered.filter(s => (new Date(s.data).getMonth() + 1).toString() === filterMonth);
    }
    
    filtered.sort((a, b) => new Date(b.data) - new Date(a.data));
    const totale = filtered.reduce((sum, s) => sum + (parseFloat(s.importo) || 0), 0);
    
    return { filteredSpese: filtered, totaleFiltrato: totale };
  }, [data.spese, filterMonth, filterYear]);

  const availableYears = useMemo(() => {
    const years = new Set(data.spese.map(s => new Date(s.data).getFullYear()));
    return Array.from(years).sort((a, b) => b - a);
  }, [data.spese]);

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

    const spesa = {
      id: editingItem?.id || uuidv4(),
      data: formData.data,
      categoria: formData.categoria,
      importo: parseFloat(formData.importo),
      descrizione: formData.descrizione,
      note: formData.note
    };

    let newSpese;
    if (editingItem) {
      newSpese = data.spese.map(s => s.id === editingItem.id ? spesa : s);
      toast.success("Spesa modificata");
    } else {
      newSpese = [...data.spese, spesa];
      toast.success("Spesa aggiunta");
    }

    await updateData({ ...data, spese: newSpese });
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
    if (window.confirm("Sei sicuro di voler eliminare questa spesa?")) {
      await deleteItemAndSync("spese", id);
    }
  };

  const clearFilters = () => {
    setFilterMonth("");
    setFilterYear("");
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-8" data-testid="spese-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white font-['Outfit'] flex items-center gap-3">
            <div className="p-2 rounded-xl bg-red-500/20">
              <TrendingDown className="text-red-400" size={28} />
            </div>
            Spese
          </h1>
          <p className="text-[#64748B] mt-1">Gestisci le tue spese</p>
        </div>
        <Button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="btn-primary rounded-xl"
          data-testid="add-spesa-btn"
        >
          <Plus size={20} className="mr-2" />
          Aggiungi Spesa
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
            {filterMonth || filterYear ? "Totale Filtrato" : "Totale Spese"}
            {filterMonth && ` - ${months.find(m => m.value === filterMonth)?.label}`}
            {filterYear && ` ${filterYear}`}
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            {filteredSpese.length} moviment{filteredSpese.length === 1 ? 'o' : 'i'}
          </p>
        </div>
        <p className="total-value expense" data-testid="total-spese">
          {formatCurrency(totaleFiltrato)}
        </p>
      </div>

      {/* Spese List */}
      <div className="glass-card card-expense rounded-2xl overflow-hidden">
        {filteredSpese.length === 0 ? (
          <div className="empty-state p-12">
            <TrendingDown size={48} className="mx-auto mb-4 text-red-400/30" />
            <p className="text-[#64748B]">Nessuna spesa registrata</p>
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
                {filteredSpese.map((spesa, index) => (
                  <motion.tr
                    key={spesa.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03 }}
                  >
                    <td className="whitespace-nowrap">
                      {format(new Date(spesa.data), "dd/MM/yyyy")}
                    </td>
                    <td>
                      <span className="badge-expense">{spesa.categoria}</span>
                    </td>
                    <td className="max-w-xs truncate">
                      {spesa.descrizione || "-"}
                    </td>
                    <td className="text-right font-semibold text-red-400">
                      -{formatCurrency(spesa.importo)}
                    </td>
                    <td>
                      <div className="flex justify-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(spesa)}
                          className="text-[#FFD700] hover:bg-[#FFD700]/10"
                          data-testid={`edit-spesa-${spesa.id}`}
                        >
                          <Edit2 size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(spesa.id)}
                          className="text-red-400 hover:bg-red-500/10"
                          data-testid={`delete-spesa-${spesa.id}`}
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
              <TrendingDown className="text-red-400" size={24} />
              {editingItem ? "Modifica Spesa" : "Nuova Spesa"}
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
                data-testid="spesa-data"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-[#94A3B8]">Categoria *</label>
              <Select 
                value={formData.categoria} 
                onValueChange={(v) => setFormData({ ...formData, categoria: v })}
              >
                <SelectTrigger className="input-dark" data-testid="spesa-categoria">
                  <SelectValue placeholder="Seleziona categoria" />
                </SelectTrigger>
                <SelectContent>
                  {data.categorieSpese.map(cat => (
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
                data-testid="spesa-importo"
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
                data-testid="spesa-descrizione"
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
                data-testid="spesa-note"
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
                data-testid="save-spesa-btn"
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
