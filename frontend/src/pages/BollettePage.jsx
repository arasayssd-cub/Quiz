import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Plus, Trash2, Edit2, FileText, Check, Calendar, AlertTriangle, ExternalLink } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../components/ui/dialog";
import { toast } from "sonner";
import { format, addMonths, addYears } from "date-fns";
import { it } from "date-fns/locale";
import { v4 as uuidv4 } from "uuid";

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR"
  }).format(amount || 0);
};

export default function BollettePage({ data, updateData, deleteItemAndSync, syncing }) {
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  
  const [formData, setFormData] = useState({
    nome: "",
    importo: "",
    scadenza: format(new Date(), "yyyy-MM-dd"),
    ricorrenza: "mensile",
    note: ""
  });

  const ricorrenze = [
    { value: "una_tantum", label: "Una tantum" },
    { value: "settimanale", label: "Settimanale" },
    { value: "mensile", label: "Mensile" },
    { value: "bimestrale", label: "Bimestrale" },
    { value: "trimestrale", label: "Trimestrale" },
    { value: "semestrale", label: "Semestrale" },
    { value: "annuale", label: "Annuale" }
  ];

  // Sort and categorize bills
  const { bolletteDaPagare, bollettepagate, prossimaScadenze } = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const thirtyDaysLater = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const daPagare = data.bollette
      .filter(b => !b.pagata)
      .sort((a, b) => new Date(a.scadenza) - new Date(b.scadenza));

    const pagate = data.bollette
      .filter(b => b.pagata)
      .sort((a, b) => new Date(b.scadenza) - new Date(a.scadenza));

    const prossime = daPagare.filter(b => {
      const scadenza = new Date(b.scadenza);
      return scadenza >= now && scadenza <= thirtyDaysLater;
    });

    return { bolletteDaPagare: daPagare, bollettepagate: pagate, prossimaScadenze: prossime };
  }, [data.bollette]);

  const resetForm = () => {
    setFormData({
      nome: "",
      importo: "",
      scadenza: format(new Date(), "yyyy-MM-dd"),
      ricorrenza: "mensile",
      note: ""
    });
    setEditingItem(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.nome || !formData.importo || !formData.scadenza) {
      toast.error("Compila tutti i campi obbligatori");
      return;
    }

    const bolletta = {
      id: editingItem?.id || uuidv4(),
      nome: formData.nome,
      importo: parseFloat(formData.importo),
      scadenza: formData.scadenza,
      ricorrenza: formData.ricorrenza,
      note: formData.note,
      pagata: editingItem?.pagata || false
    };

    let newBollette;
    if (editingItem) {
      newBollette = data.bollette.map(b => b.id === editingItem.id ? bolletta : b);
      toast.success("Bolletta modificata");
    } else {
      newBollette = [...data.bollette, bolletta];
      toast.success("Bolletta aggiunta");
    }

    await updateData({ ...data, bollette: newBollette });
    resetForm();
    setShowForm(false);
  };

  const handleEdit = (item) => {
    setFormData({
      nome: item.nome,
      importo: item.importo.toString(),
      scadenza: item.scadenza,
      ricorrenza: item.ricorrenza || "mensile",
      note: item.note || ""
    });
    setEditingItem(item);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm("Sei sicuro di voler eliminare questa bolletta?")) {
      await deleteItemAndSync("bollette", id);
    }
  };

  const handlePaga = async (bolletta) => {
    // Add as expense
    const spesa = {
      id: uuidv4(),
      data: format(new Date(), "yyyy-MM-dd"),
      categoria: "Bollette",
      importo: bolletta.importo,
      descrizione: `Pagamento: ${bolletta.nome}`,
      note: bolletta.note || ""
    };

    // Calculate next due date based on recurrence
    let nuovaScadenza = null;
    const currentScadenza = new Date(bolletta.scadenza);
    
    switch (bolletta.ricorrenza) {
      case "settimanale":
        nuovaScadenza = new Date(currentScadenza.getTime() + 7 * 24 * 60 * 60 * 1000);
        break;
      case "mensile":
        nuovaScadenza = addMonths(currentScadenza, 1);
        break;
      case "bimestrale":
        nuovaScadenza = addMonths(currentScadenza, 2);
        break;
      case "trimestrale":
        nuovaScadenza = addMonths(currentScadenza, 3);
        break;
      case "semestrale":
        nuovaScadenza = addMonths(currentScadenza, 6);
        break;
      case "annuale":
        nuovaScadenza = addYears(currentScadenza, 1);
        break;
      default:
        // una_tantum - mark as paid
        break;
    }

    let newBollette;
    if (nuovaScadenza) {
      // Update the bill with new due date
      newBollette = data.bollette.map(b => 
        b.id === bolletta.id 
          ? { ...b, scadenza: format(nuovaScadenza, "yyyy-MM-dd"), pagata: false }
          : b
      );
    } else {
      // Mark as paid for one-time bills
      newBollette = data.bollette.map(b => 
        b.id === bolletta.id ? { ...b, pagata: true } : b
      );
    }

    await updateData({
      ...data,
      bollette: newBollette,
      spese: [...data.spese, spesa]
    });

    toast.success(`${bolletta.nome} pagata e registrata come spesa`);
  };

  const addToGoogleCalendar = (bolletta) => {
    const scadenza = new Date(bolletta.scadenza);
    const title = encodeURIComponent(`💳 ${bolletta.nome} - €${bolletta.importo}`);
    const details = encodeURIComponent(`Importo: €${bolletta.importo}\nRicorrenza: ${bolletta.ricorrenza}\n${bolletta.note || ''}`);
    const dateStr = format(scadenza, "yyyyMMdd");
    
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dateStr}/${dateStr}&details=${details}`;
    window.open(url, '_blank');
  };

  const getDaysUntil = (scadenza) => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const dueDate = new Date(scadenza);
    dueDate.setHours(0, 0, 0, 0);
    return Math.ceil((dueDate - now) / (1000 * 60 * 60 * 24));
  };

  const BollettaCard = ({ bolletta, showActions = true }) => {
    const daysUntil = getDaysUntil(bolletta.scadenza);
    const isOverdue = daysUntil < 0;
    const isCritical = daysUntil >= 0 && daysUntil <= 3;
    const isUrgent = daysUntil > 3 && daysUntil <= 7;

    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`glass-card p-4 rounded-xl ${
          isOverdue ? 'scadenza-critica border-l-4 border-red-500' :
          isCritical ? 'scadenza-critica border-l-4 border-red-500' :
          isUrgent ? 'scadenza-urgente border-l-4 border-amber-500' : ''
        }`}
      >
        <div className="flex justify-between items-start mb-3">
          <div>
            <h3 className="font-semibold text-white">{bolletta.nome}</h3>
            <p className="text-xs text-[#64748B]">{bolletta.ricorrenza}</p>
          </div>
          <span className="text-lg font-bold text-amber-400">
            {formatCurrency(bolletta.importo)}
          </span>
        </div>

        <div className="flex items-center gap-2 mb-3">
          <Calendar size={14} className="text-[#64748B]" />
          <span className="text-sm text-[#94A3B8]">
            {format(new Date(bolletta.scadenza), "dd MMMM yyyy", { locale: it })}
          </span>
          {!bolletta.pagata && (
            <span className={`text-xs px-2 py-0.5 rounded-full ${
              isOverdue ? 'bg-red-500/20 text-red-400' :
              isCritical ? 'bg-red-500/20 text-red-400' :
              isUrgent ? 'bg-amber-500/20 text-amber-400' :
              'bg-[#2F4F4F] text-[#94A3B8]'
            }`}>
              {isOverdue ? `Scaduta da ${Math.abs(daysUntil)} giorni` :
               daysUntil === 0 ? 'Oggi!' :
               daysUntil === 1 ? 'Domani' :
               `${daysUntil} giorni`}
            </span>
          )}
        </div>

        {bolletta.note && (
          <p className="text-xs text-[#64748B] mb-3">{bolletta.note}</p>
        )}

        {showActions && (
          <div className="flex flex-wrap gap-2">
            {!bolletta.pagata && (
              <Button
                size="sm"
                onClick={() => handlePaga(bolletta)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
                data-testid={`paga-bolletta-${bolletta.id}`}
              >
                <Check size={14} className="mr-1" />
                Paga
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              onClick={() => addToGoogleCalendar(bolletta)}
              className="text-[#FFD700] hover:bg-[#FFD700]/10"
            >
              <ExternalLink size={14} className="mr-1" />
              Calendario
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => handleEdit(bolletta)}
              className="text-[#FFD700] hover:bg-[#FFD700]/10"
              data-testid={`edit-bolletta-${bolletta.id}`}
            >
              <Edit2 size={14} />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => handleDelete(bolletta.id)}
              className="text-red-400 hover:bg-red-500/10"
              data-testid={`delete-bolletta-${bolletta.id}`}
            >
              <Trash2 size={14} />
            </Button>
          </div>
        )}
      </motion.div>
    );
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-8" data-testid="bollette-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white font-['Outfit'] flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/20">
              <FileText className="text-amber-400" size={28} />
            </div>
            Bollette e Abbonamenti
          </h1>
          <p className="text-[#64748B] mt-1">Gestisci le tue scadenze</p>
        </div>
        <Button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="btn-primary rounded-xl"
          data-testid="add-bolletta-btn"
        >
          <Plus size={20} className="mr-2" />
          Aggiungi Bolletta
        </Button>
      </div>

      {/* Upcoming Due Dates Warning */}
      {prossimaScadenze.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card card-bills p-4 rounded-2xl border-l-4 border-amber-500"
        >
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="text-amber-400" size={20} />
            <h2 className="font-semibold text-white">
              Prossime Scadenze ({prossimaScadenze.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {prossimaScadenze.map(b => (
              <BollettaCard key={b.id} bolletta={b} />
            ))}
          </div>
        </motion.div>
      )}

      {/* Active Bills */}
      <div className="glass-card card-bills p-6 rounded-2xl">
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <FileText className="text-amber-400" size={20} />
          Bollette Attive ({bolletteDaPagare.length})
        </h2>
        
        {bolletteDaPagare.length === 0 ? (
          <div className="empty-state">
            <FileText size={48} className="mx-auto mb-4 text-amber-400/30" />
            <p className="text-[#64748B]">Nessuna bolletta attiva</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {bolletteDaPagare.map(b => (
              <BollettaCard key={b.id} bolletta={b} />
            ))}
          </div>
        )}
      </div>

      {/* Paid Bills */}
      {bollettepagate.length > 0 && (
        <div className="glass-card p-6 rounded-2xl opacity-75">
          <h2 className="text-lg font-semibold text-white mb-4">
            Bollette Pagate ({bollettepagate.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {bollettepagate.slice(0, 6).map(b => (
              <BollettaCard key={b.id} bolletta={b} showActions={false} />
            ))}
          </div>
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="bg-[#1A2626] border-[#FFD700]/20 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-['Outfit'] flex items-center gap-2">
              <FileText className="text-amber-400" size={24} />
              {editingItem ? "Modifica Bolletta" : "Nuova Bolletta"}
            </DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm text-[#94A3B8]">Nome *</label>
              <Input
                type="text"
                value={formData.nome}
                onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                className="input-dark"
                placeholder="Es: Netflix, Enel, Affitto"
                data-testid="bolletta-nome"
                required
              />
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
                data-testid="bolletta-importo"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-[#94A3B8]">Scadenza *</label>
              <Input
                type="date"
                value={formData.scadenza}
                onChange={(e) => setFormData({ ...formData, scadenza: e.target.value })}
                className="input-dark"
                data-testid="bolletta-scadenza"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-[#94A3B8]">Ricorrenza</label>
              <Select 
                value={formData.ricorrenza} 
                onValueChange={(v) => setFormData({ ...formData, ricorrenza: v })}
              >
                <SelectTrigger className="input-dark" data-testid="bolletta-ricorrenza">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ricorrenze.map(r => (
                    <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm text-[#94A3B8]">Note</label>
              <Input
                type="text"
                value={formData.note}
                onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                className="input-dark"
                placeholder="Note aggiuntive"
                data-testid="bolletta-note"
              />
            </div>

            <DialogFooter className="gap-2">
              <Button type="button" variant="ghost" onClick={() => setShowForm(false)} className="text-[#94A3B8]">
                Annulla
              </Button>
              <Button type="submit" className="btn-primary" disabled={syncing} data-testid="save-bolletta-btn">
                {syncing ? "Salvataggio..." : editingItem ? "Salva" : "Aggiungi"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
