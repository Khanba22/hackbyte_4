import React, { useState, useMemo } from "react";
import { X, Search, Check, Database, ArrowRight, Plus } from "lucide-react";
import { AllModels } from "@/data/TemplateModels";
import { ModelInterface } from "@/interfaces";
import { Button } from "@/UI/Button";

interface ModelTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (models: ModelInterface[]) => void;
  existingModelNames?: string[];
}

const ModelTemplateModal: React.FC<ModelTemplateModalProps> = ({
  isOpen,
  onClose,
  onImport,
  existingModelNames = [],
}) => {
  console.log("Existing Model Names:", existingModelNames);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [expandedModels, setExpandedModels] = useState<Set<string>>(new Set());
  
  // RE-IMPLEMENTING STATE TO FIX SELECTION BUG
  // We will track selection by composite key: `${category}-${model.name}`
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());

  // Flatten all models from templates into a single list with category info
  const allModelsList = useMemo(() => {
    const list: { model: ModelInterface; category: string }[] = [];
    Object.entries(AllModels).forEach(([category, models]) => {
      (models as ModelInterface[]).forEach((model) => {
        list.push({ model, category });
      });
    });
    return list;
  }, []);

  // Filter models based on search and category
  const filteredModels = useMemo(() => {
    return allModelsList.filter((item) => {
      const matchesSearch = item.model.name
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
      const matchesCategory =
        activeCategory === "All" || item.category === activeCategory;
      return matchesSearch && matchesCategory;
    });
  }, [allModelsList, searchTerm, activeCategory]);

  const categories = ["All", ...Object.keys(AllModels)];

  const handleToggleSelection = (model: ModelInterface, category: string) => {
    const isExisting = existingModelNames.some(
      (name) => name.toLowerCase().trim() === model.name.toLowerCase().trim()
    );
    if (isExisting) return;
    
    const key = `${category}-${model.name}`;
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const handleToggleExpansion = (e: React.MouseEvent, category: string, modelName: string) => {
    e.stopPropagation();
    const key = `${category}-${modelName}`;
    setExpandedModels((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const handleImport = () => {
    // Reconstruct ModelInterface[] from selectedKeys
    const modelsToImport = allModelsList
      .filter(({ model, category }) => selectedKeys.has(`${category}-${model.name}`))
      .map(({ model }) => model);
    
    onImport(modelsToImport);
    onClose();
    setSelectedKeys(new Set());
    setExpandedModels(new Set());
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl h-[85vh] flex flex-col overflow-hidden border border-gray-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-white shrink-0">
          <div>
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Database className="w-5 h-5 text-indigo-600" />
              Import Models from Template
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Select pre-configured models to add to your project
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400 hover:text-gray-600"
          >
            <X size={20} />
          </button>
        </div>

        {/* Main Content */}
        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar - Categories */}
          <div className="w-64 border-r border-gray-100 bg-gray-50/50 p-4 overflow-y-auto shrink-0">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 px-2">
              Categories
            </h3>
            <div className="space-y-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    activeCategory === cat
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Content Area */}
          <div className="flex-1 flex flex-col min-w-0 bg-white">
            {/* Search Bar */}
            <div className="p-4 border-b border-gray-100 bg-white">
              <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search models..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                />
              </div>
            </div>

            {/* Models Grid */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredModels.map(({ model, category }) => {
                  const key = `${category}-${model.name}`;
                  const isSelected = selectedKeys.has(key);
                  const isExpanded = expandedModels.has(key);
                  const isExisting = existingModelNames.some(
                    (name) => name.toLowerCase().trim() === model.name.toLowerCase().trim()
                  );
                  
                  return (
                    <div
                      key={key}
                      onClick={() => handleToggleSelection(model, category)}
                      className={`group relative p-4 rounded-xl border-2 transition-all flex flex-col ${
                        isExisting 
                          ? "border-gray-100 bg-gray-50 cursor-not-allowed opacity-60" 
                          : isSelected
                            ? "border-indigo-600 bg-indigo-50/30 cursor-pointer hover:shadow-md"
                            : "border-gray-100 hover:border-indigo-200 bg-white cursor-pointer hover:shadow-md"
                      }`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex items-center gap-2">
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                              isExisting
                                ? "bg-gray-200 text-gray-400"
                                : isSelected
                                  ? "bg-indigo-600 text-white"
                                  : "bg-gray-100 text-gray-500 group-hover:bg-indigo-100 group-hover:text-indigo-600"
                            }`}
                          >
                            <Database size={16} />
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-900">
                              {model.name}
                            </h3>
                            <span className="text-xs text-gray-500">
                              {category}
                            </span>
                          </div>
                        </div>
                        <div
                          className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${
                            isExisting
                              ? "border-transparent"
                              : isSelected
                                ? "bg-indigo-600 border-indigo-600"
                                : "border-gray-300 bg-white"
                          }`}
                        >
                          {isExisting ? (
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Added</span>
                          ) : isSelected && (
                            <Check size={12} className="text-white" />
                          )}
                        </div>
                      </div>

                      <div className="space-y-1 flex-1">
                        {(isExpanded ? model.properties : model.properties.slice(0, 3)).map((prop) => (
                          <div
                            key={prop.name}
                            className="text-xs text-gray-500 flex items-center gap-1"
                          >
                            <span className="w-1 h-1 rounded-full bg-gray-300" />
                            {prop.name}
                            <span className="text-gray-300">
                              ({prop.type})
                            </span>
                          </div>
                        ))}
                        
                        {model.properties.length > 3 && (
                          <button
                            onClick={(e) => handleToggleExpansion(e, category, model.name)}
                            className="text-xs text-indigo-600 hover:text-indigo-800 font-medium mt-2 focus:outline-none"
                          >
                            {isExpanded ? "Show Less" : `+${model.properties.length - 3} more properties`}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-between items-center shrink-0">
          <div className="text-sm text-gray-500">
            {selectedKeys.size} model{selectedKeys.size !== 1 && "s"}{" "}
            selected
          </div>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleImport}
              disabled={selectedKeys.size === 0}
              className="flex items-center gap-2"
            >
              <Plus size={16} />
              Import Selected
              <ArrowRight size={16} />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ModelTemplateModal;
