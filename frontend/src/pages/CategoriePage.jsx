import { useState } from "react";
import { motion } from "framer-motion";
import { Plus, Trash2, Tags, TrendingUp, TrendingDown } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { toast } from "sonner";

export default function CategoriePage({ data, updateData, syncing }) {
  const [newCategoriaEntrata, setNewCategoriaEntrata] = useState("");
  const [newCategoriaSpesa, setNewCategoriaSpesa] = useState("");

  const handleAddCategoriaEntrata = async (e) => {
    e.preventDefault();
    if (!newCategoriaEntrata.trim()) return;
    
    if (data.categorieEntrate.includes(newCategoriaEntrata.trim())) {
      toast.error("Categoria già esistente");
      return;
    }

    await updateData({
      ...data,
      categorieEntrate: [...data.categorieEntrate, newCategoriaEntrata.trim()]
    });
    setNewCategoriaEntrata("");
    toast.success("Categoria entrate aggiunta");
  };

  const handleAddCategoriaSpesa = async (e) => {
    e.preventDefault();
    if (!newCategoriaSpesa.trim()) return;
    
    if (data.categorieSpese.includes(newCategoriaSpesa.trim())) {
      toast.error("Categoria già esistente");
      return;
    }

    await updateData({
      ...data,
      categorieSpese: [...data.categorieSpese, newCategoriaSpesa.trim()]
    });
    setNewCategoriaSpesa("");
    toast.success("Categoria spese aggiunta");
  };

  const handleDeleteCategoriaEntrata = async (categoria) => {
    const isUsed = data.entrate.some(e => e.categoria === categoria);
    if (isUsed) {
      toast.error("Impossibile eliminare: categoria in uso");
      return;
    }

    await updateData({
      ...data,
      categorieEntrate: data.categorieEntrate.filter(c => c !== categoria)
    });
    toast.success("Categoria eliminata");
  };

  const handleDeleteCategoriaSpesa = async (categoria) => {
    const isUsed = data.spese.some(s => s.categoria === categoria);
    if (isUsed) {
      toast.error("Impossibile eliminare: categoria in uso");
      return;
    }

    await updateData({
      ...data,
      categorieSpese: data.categorieSpese.filter(c => c !== categoria)
    });
    toast.success("Categoria eliminata");
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-8" data-testid="categorie-page">
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-white font-['Outfit'] flex items-center gap-3">
          <div className="p-2 rounded-xl bg-[#FFD700]/20">
            <Tags className="text-[#FFD700]" size={28} />
          </div>
          Gestione Categorie
        </h1>
        <p className="text-[#64748B] mt-1">Personalizza le categorie di entrate e spese</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Categorie Entrate */}
        <div className="glass-card card-income p-6 rounded-2xl">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <TrendingUp className="text-emerald-400" size={20} />
            Categorie Entrate
          </h2>

          <form onSubmit={handleAddCategoriaEntrata} className="flex gap-2 mb-4">
            <Input
              type="text"
              value={newCategoriaEntrata}
              onChange={(e) => setNewCategoriaEntrata(e.target.value)}
              placeholder="Nuova categoria"
              className="input-dark flex-1"
              data-testid="new-categoria-entrata"
            />
            <Button type="submit" className="btn-primary" disabled={syncing} data-testid="add-categoria-entrata-btn">
              <Plus size={18} />
            </Button>
          </form>

          <div className="space-y-2">
            {data.categorieEntrate.map((cat, index) => (
              <motion.div
                key={cat}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.03 }}
                className="flex items-center justify-between p-3 rounded-xl bg-[#0F1717]/50 hover:bg-[#0F1717] transition-colors group"
              >
                <span className="text-white">{cat}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDeleteCategoriaEntrata(cat)}
                  className="text-red-400 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-opacity"
                  data-testid={`delete-cat-entrata-${cat}`}
                >
                  <Trash2 size={16} />
                </Button>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Categorie Spese */}
        <div className="glass-card card-expense p-6 rounded-2xl">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <TrendingDown className="text-red-400" size={20} />
            Categorie Spese
          </h2>

          <form onSubmit={handleAddCategoriaSpesa} className="flex gap-2 mb-4">
            <Input
              type="text"
              value={newCategoriaSpesa}
              onChange={(e) => setNewCategoriaSpesa(e.target.value)}
              placeholder="Nuova categoria"
              className="input-dark flex-1"
              data-testid="new-categoria-spesa"
            />
            <Button type="submit" className="btn-primary" disabled={syncing} data-testid="add-categoria-spesa-btn">
              <Plus size={18} />
            </Button>
          </form>

          <div className="space-y-2">
            {data.categorieSpese.map((cat, index) => (
              <motion.div
                key={cat}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.03 }}
                className="flex items-center justify-between p-3 rounded-xl bg-[#0F1717]/50 hover:bg-[#0F1717] transition-colors group"
              >
                <span className="text-white">{cat}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDeleteCategoriaSpesa(cat)}
                  className="text-red-400 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-opacity"
                  data-testid={`delete-cat-spesa-${cat}`}
                >
                  <Trash2 size={16} />
                </Button>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
