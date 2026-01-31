import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Plus, Trash2, Edit2, StickyNote, Search } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../components/ui/dialog";
import { toast } from "sonner";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import { v4 as uuidv4 } from "uuid";

export default function NotePage({ data, updateData, deleteItemAndSync, syncing }) {
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  
  const [formData, setFormData] = useState({
    data: format(new Date(), "yyyy-MM-dd"),
    testo: ""
  });

  // Filter and sort notes
  const filteredNote = useMemo(() => {
    let filtered = [...data.note];
    
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(n => 
        n.testo.toLowerCase().includes(term) ||
        format(new Date(n.data), "dd MMMM yyyy", { locale: it }).toLowerCase().includes(term)
      );
    }
    
    return filtered.sort((a, b) => new Date(b.data) - new Date(a.data));
  }, [data.note, searchTerm]);

  const resetForm = () => {
    setFormData({
      data: format(new Date(), "yyyy-MM-dd"),
      testo: ""
    });
    setEditingItem(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.testo.trim()) {
      toast.error("Inserisci il testo della nota");
      return;
    }

    const nota = {
      id: editingItem?.id || uuidv4(),
      data: formData.data,
      testo: formData.testo.trim()
    };

    let newNote;
    if (editingItem) {
      newNote = data.note.map(n => n.id === editingItem.id ? nota : n);
      toast.success("Nota modificata");
    } else {
      newNote = [...data.note, nota];
      toast.success("Nota aggiunta");
    }

    await updateData({ ...data, note: newNote });
    resetForm();
    setShowForm(false);
  };

  const handleEdit = (item) => {
    setFormData({
      data: item.data,
      testo: item.testo
    });
    setEditingItem(item);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm("Sei sicuro di voler eliminare questa nota?")) {
      await deleteItemAndSync("note", id);
    }
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-8" data-testid="note-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white font-['Outfit'] flex items-center gap-3">
            <div className="p-2 rounded-xl bg-purple-500/20">
              <StickyNote className="text-purple-400" size={28} />
            </div>
            Note
          </h1>
          <p className="text-[#64748B] mt-1">Appunti e promemoria personali</p>
        </div>
        <Button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="btn-primary rounded-xl"
          data-testid="add-nota-btn"
        >
          <Plus size={20} className="mr-2" />
          Nuova Nota
        </Button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
        <Input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Cerca nelle note..."
          className="input-dark pl-10"
          data-testid="search-note"
        />
      </div>

      {/* Notes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredNote.length === 0 ? (
          <div className="col-span-full glass-card p-12 rounded-2xl">
            <div className="empty-state">
              <StickyNote size={48} className="mx-auto mb-4 text-purple-400/30" />
              <p className="text-[#64748B]">
                {searchTerm ? "Nessuna nota trovata" : "Nessuna nota creata"}
              </p>
            </div>
          </div>
        ) : (
          filteredNote.map((nota, index) => (
            <motion.div
              key={nota.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="glass-card p-5 rounded-2xl hover:border-purple-500/30 transition-all group"
            >
              <div className="flex justify-between items-start mb-3">
                <span className="text-xs text-[#64748B] bg-[#2F4F4F] px-2 py-1 rounded">
                  {format(new Date(nota.data), "dd MMM yyyy", { locale: it })}
                </span>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEdit(nota)}
                    className="text-[#FFD700] hover:bg-[#FFD700]/10 h-8 w-8 p-0"
                    data-testid={`edit-nota-${nota.id}`}
                  >
                    <Edit2 size={14} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(nota.id)}
                    className="text-red-400 hover:bg-red-500/10 h-8 w-8 p-0"
                    data-testid={`delete-nota-${nota.id}`}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
              
              <p className="text-white whitespace-pre-wrap text-sm leading-relaxed">
                {nota.testo}
              </p>
            </motion.div>
          ))
        )}
      </div>

      {/* Total count */}
      {filteredNote.length > 0 && (
        <p className="text-center text-[#64748B] text-sm">
          {filteredNote.length} nota{filteredNote.length !== 1 ? 'e' : ''} 
          {searchTerm && ` trovata${filteredNote.length !== 1 ? 'e' : ''}`}
        </p>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="bg-[#1A2626] border-[#FFD700]/20 text-white max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-xl font-['Outfit'] flex items-center gap-2">
              <StickyNote className="text-purple-400" size={24} />
              {editingItem ? "Modifica Nota" : "Nuova Nota"}
            </DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm text-[#94A3B8]">Data</label>
              <Input
                type="date"
                value={formData.data}
                onChange={(e) => setFormData({ ...formData, data: e.target.value })}
                className="input-dark"
                data-testid="nota-data"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-[#94A3B8]">Testo *</label>
              <Textarea
                value={formData.testo}
                onChange={(e) => setFormData({ ...formData, testo: e.target.value })}
                className="input-dark min-h-[150px] resize-none"
                placeholder="Scrivi la tua nota..."
                data-testid="nota-testo"
                required
              />
            </div>

            <DialogFooter className="gap-2">
              <Button type="button" variant="ghost" onClick={() => setShowForm(false)} className="text-[#94A3B8]">
                Annulla
              </Button>
              <Button type="submit" className="btn-primary" disabled={syncing} data-testid="save-nota-btn">
                {syncing ? "Salvataggio..." : editingItem ? "Salva" : "Aggiungi"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
