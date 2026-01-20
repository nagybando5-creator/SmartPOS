// 📂 INTERAKTÍV KATEGÓRIA FA

// --- Icons (Heroicons style) ---
const Icons = {
    Folder: () => <svg className="w-5 h-5 text-emerald-500/80" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" /></svg>,
    FolderOpen: () => <svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9a2 2 0 00-2 2v5a2 2 0 01-2 2z" /></svg>,
    Plus: () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>,
    Trash: () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>,
    Edit: () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>,
    ChevronRight: () => <svg className="w-4 h-4 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>,
    ChevronDown: () => <svg className="w-4 h-4 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>,
    Search: () => <svg className="w-4 h-4 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>,
    Close: () => <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>,
    Maximize: () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>,
    Minimize: () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 14h6m0 0v6m0-6L4 20m16-6h-6m0 0v6m0-6l6 6M10 4v6m0 0H4m6 0L4 4m10 0v6m0 0h6m-6 0l6-6" /></svg>
};

function CategoryManager({ onClose, categories, setCategories, products }) {
    const [newCategoryName, setNewCategoryName] = React.useState("");
    const [selectedParent, setSelectedParent] = React.useState(null);
    const [selectedColor, setSelectedColor] = React.useState("#10b981");

    // Pro Features State
    const [expandedNodes, setExpandedNodes] = React.useState(new Set());
    const [searchTerm, setSearchTerm] = React.useState("");
    const [draggedNode, setDraggedNode] = React.useState(null);
    const [contextMenu, setContextMenu] = React.useState(null); // { x, y, nodeId }
    const [editingId, setEditingId] = React.useState(null);
    const [editForm, setEditForm] = React.useState({ name: "", parentId: null, color: "" });
    const [isFullScreen, setIsFullScreen] = React.useState(false);
    const [focusedNodeId, setFocusedNodeId] = React.useState(null); // For keyboard navigation

    // Stats for "Fullness" visualization 

    const maxProductCount = React.useMemo(() => {
        if (!products || products.length === 0) return 1;
        // Count products per category manually or just use a safe estimation
        // For simplicity, we'll calculate it on the fly or pass it down
        return products.length; // Simplified for relative scaling
    }, [products]);

    const colors = ["#10b981", "#3b82f6", "#ef4444", "#f59e0b", "#8b5cf6", "#ec4899", "#64748b"];

    // --- Helpers ---

    // Optimization: Pre-calculate counts for all categories once when products change
    const categoryCounts = React.useMemo(() => {
        if (!products || !categories) return {};

        // 1. Build map of category Name -> ID and ID -> Children IDs
        const catIdMap = {}; // name -> id
        const catHierarchy = {}; // id -> [childIds]

        categories.forEach(c => {
            catIdMap[c.name] = c.id;
            if (!catHierarchy[c.id]) catHierarchy[c.id] = [];
            if (c.parentId) {
                if (!catHierarchy[c.parentId]) catHierarchy[c.parentId] = [];
                catHierarchy[c.parentId].push(c.id);
            }
        });

        // 2. Count direct products for each category
        const directCounts = {}; // name -> count
        products.forEach(p => {
            if (!p.category) return;
            directCounts[p.category] = (directCounts[p.category] || 0) + 1;
        });

        // 3. Recursive Helper to get total count (direct + children)
        // Cache results to avoid re-traversal
        const cache = {};

        const getTotalCount = (catName) => {
            if (cache[catName] !== undefined) return cache[catName];

            let total = directCounts[catName] || 0;
            const catId = catIdMap[catName];

            if (catId && catHierarchy[catId]) {
                catHierarchy[catId].forEach(childId => {
                    const child = categories.find(c => c.id === childId);
                    if (child) {
                        total += getTotalCount(child.name);
                    }
                });
            }

            cache[catName] = total;
            return total;
        };

        // 4. Build final map
        const finalCounts = {};
        categories.forEach(c => {
            finalCounts[c.name] = getTotalCount(c.name);
        });

        return finalCounts;
    }, [products, categories]);

    const maxCountInTree = React.useMemo(() => {
        if (!categories.length) return 1;
        const counts = Object.values(categoryCounts);
        const max = Math.max(...counts, 0);
        return max > 0 ? max : 1;
    }, [categoryCounts, categories]);


    // --- Search Logic ---

    // Filter categories based on search term and return a Set of IDs to keep (including parents)
    const filteredNodeIds = React.useMemo(() => {
        if (!searchTerm) return null; // Null means show all
        const matchingIds = new Set();
        const term = searchTerm.toLowerCase();

        // 1. Find direct matches
        categories.forEach(c => {
            if (c.name.toLowerCase().includes(term)) {
                matchingIds.add(c.id);
                // add match to parents
                let parentId = c.parentId;
                while (parentId) {
                    matchingIds.add(parentId);
                    const parent = categories.find(p => p.id === parentId);
                    parentId = parent ? parent.parentId : null;
                }
            }
        });
        return matchingIds;
    }, [searchTerm, categories]);

    // Auto-expand on search
    React.useEffect(() => {
        if (filteredNodeIds) {
            setExpandedNodes(prev => {
                const newExp = new Set(prev);
                filteredNodeIds.forEach(id => newExp.add(id));
                return newExp;
            });
        }
    }, [filteredNodeIds]);


    // --- Keyboard Navigation & Helpers ---

    // Flatten the tree into a linear list of visible nodes based on expansion state
    const visibleNodes = React.useMemo(() => {
        const list = [];
        const traverse = (parentId = null) => {
            const children = categories
                .filter(c => c.parentId === parentId)
            // Optional: sort by name if needed, but current usage relies on default order
            // .sort((a, b) => a.name.localeCompare(b.name));

            children.forEach(node => {
                // Apply search filter if active
                if (filteredNodeIds && !filteredNodeIds.has(node.id)) return;

                list.push(node);
                if (expandedNodes.has(node.id)) {
                    traverse(node.id);
                }
            });
        };
        traverse(null);
        return list;
    }, [categories, expandedNodes, filteredNodeIds]);

    React.useEffect(() => {
        const handleKeyDown = (e) => {
            if (!focusedNodeId && visibleNodes.length > 0) {
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                    setFocusedNodeId(visibleNodes[0].id);
                    e.preventDefault();
                }
                return;
            }

            const currentIndex = visibleNodes.findIndex(n => n.id === focusedNodeId);
            if (currentIndex === -1) return;

            switch (e.key) {
                case 'ArrowDown':
                    e.preventDefault();
                    if (currentIndex < visibleNodes.length - 1) {
                        setFocusedNodeId(visibleNodes[currentIndex + 1].id);
                    }
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    if (currentIndex > 0) {
                        setFocusedNodeId(visibleNodes[currentIndex - 1].id);
                    }
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    // Expand if has children
                    const node = visibleNodes[currentIndex];
                    const hasChildren = categories.some(c => c.parentId === node.id);
                    if (hasChildren) {
                        if (!expandedNodes.has(node.id)) {
                            setExpandedNodes(prev => new Set(prev).add(node.id));
                        } else {
                            // If already expanded, move to first child (which is next in visibleNodes)
                            if (currentIndex < visibleNodes.length - 1) {
                                setFocusedNodeId(visibleNodes[currentIndex + 1].id);
                            }
                        }
                    }
                    break;
                case 'ArrowLeft':
                    e.preventDefault();
                    const currentNode = visibleNodes[currentIndex];
                    if (expandedNodes.has(currentNode.id)) {
                        // Collapse
                        setExpandedNodes(prev => {
                            const next = new Set(prev);
                            next.delete(currentNode.id);
                            return next;
                        });
                    } else if (currentNode.parentId) {
                        // Move to parent
                        setFocusedNodeId(currentNode.parentId);
                    }
                    break;
                case 'Enter':
                    // e.preventDefault();
                    // Optional: Trigger edit or context menu
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [focusedNodeId, visibleNodes, categories, expandedNodes]);


    // --- Actions ---

    const handleAdd = (e) => {
        if (e) e.preventDefault();
        if (!newCategoryName) return;
        const newCat = {
            id: Date.now().toString(),
            name: newCategoryName,
            parentId: selectedParent,
            color: selectedColor
        };
        setCategories([...categories, newCat]);
        setNewCategoryName("");
    };

    const handleDelete = (catId) => {
        const hasChildren = categories.some(c => c.parentId === catId);
        if (hasChildren) {
            alert("Nem törölhető! Ez a kategória alkategóriákat tartalmaz.");
            return;
        }
        if (confirm(`Biztosan törölni szeretnéd?`)) {
            setCategories(categories.filter(c => c.id !== catId));
        }
        setContextMenu(null);
    };

    const startEdit = (cat) => {
        setEditingId(cat.id);
        setEditForm({ name: cat.name, parentId: cat.parentId, color: cat.color });
        setContextMenu(null);
    };

    const saveEdit = () => {
        if (!editForm.name) return;
        // Circular check is simple here: parent cannot be itself
        if (editForm.parentId === editingId) {
            alert("Egy kategória nem lehet saját maga szülője!");
            return;
        }
        setCategories(categories.map(c => c.id === editingId ? { ...c, ...editForm } : c));
        setEditingId(null);
    };

    const toggleNode = (id) => {
        setExpandedNodes(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const expandAll = () => {
        setExpandedNodes(new Set(categories.map(c => c.id)));
    };

    const collapseAll = () => setExpandedNodes(new Set());


    // --- Drag & Drop ---

    const onDragStart = (e, node) => {
        e.stopPropagation();
        setDraggedNode(node);
        // dataTransfer set for compatibility
        e.dataTransfer.setData("text/plain", node.id);
        e.dataTransfer.effectAllowed = "move";
    };

    const onDragOver = (e) => {
        e.preventDefault(); // Necessary to allow dropping
        e.dataTransfer.dropEffect = "move";
    };

    const onDrop = (e, targetNode) => {
        e.preventDefault();
        e.stopPropagation();

        if (!draggedNode) return;
        if (draggedNode.id === targetNode.id) return; // Drop on self

        // Check Loop: Target cannot be a descendant of Dragged
        let check = targetNode;
        while (check.parentId) {
            if (check.parentId === draggedNode.id) {
                alert("Nem helyezhetsz egy kategóriát a saját gyermeke alá!");
                setDraggedNode(null);
                return;
            }
            const parent = categories.find(c => c.id === check.parentId);
            if (!parent) break;
            check = parent;
        }

        // Apply change
        if (confirm(`Áthelyezed a(z) "${draggedNode.name}" kategóriát a(z) "${targetNode.name}" alá?`)) {
            setCategories(prev => prev.map(c =>
                c.id === draggedNode.id ? { ...c, parentId: targetNode.id } : c
            ));
            // Ensure target is expanded
            setExpandedNodes(prev => new Set(prev).add(targetNode.id));
        }
        setDraggedNode(null);
    };

    // --- Component: CategoryNode ---

    const CategoryNode = ({ category, depth = 0 }) => {
        const matching = !filteredNodeIds || filteredNodeIds.has(category.id);
        if (!matching) return null;

        const children = categories.filter(c => c.parentId === category.id);
        const hasChildren = children.length > 0;
        const isExpanded = expandedNodes.has(category.id);
        const isEditing = editingId === category.id;
        const productCount = categoryCounts[category.name] || 0;

        // Visual Fullness (Logarithmic scale for better viz)
        const fullnessPercent = Math.min(100, (productCount / maxCountInTree) * 100);

        // Dragover state local to this node for visual feedback
        const [isDragOver, setIsDragOver] = React.useState(false);

        const handleDragOver = (e) => {
            e.preventDefault(); // Necessary
            e.stopPropagation();

            // Optimization: Only update state if needed to prevent flicker/lag
            if (draggedNode && draggedNode.id !== category.id) {
                e.dataTransfer.dropEffect = "move";
                if (!isDragOver) {
                    setIsDragOver(true);
                }
            }
        };

        const handleDragLeave = (e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragOver(false);
        };

        const handleDrop = (e) => {
            setIsDragOver(false);
            onDrop(e, category);
        };

        return (
            <div
                className="select-none relative group/node"
                onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setContextMenu({ x: e.clientX, y: e.clientY, nodeId: category.id, category });
                }}
            >
                {/* Tree Guide Line */}
                {depth > 0 && (
                    <div
                        className="absolute left-0 top-0 bottom-0 w-px bg-white/5"
                        style={{ left: `${(depth * 32) - 16}px` }}
                    />
                )}

                <div
                    className={`
                        relative flex items-center gap-3 p-3 my-1 rounded-xl transition-all duration-200 border
                        ${draggedNode?.id === category.id
                            ? 'opacity-40 border-dashed border-zinc-500 bg-zinc-900/50'
                            : isDragOver
                                ? 'bg-emerald-500/10 border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.2)] scale-[1.01] z-10'
                                : 'bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/10 hover:shadow-lg hover:translate-x-1'}
                        ${searchTerm && matching && category.name.toLowerCase().includes(searchTerm.toLowerCase()) ? 'ring-1 ring-emerald-500/50 bg-emerald-500/5' : ''}
                        ${focusedNodeId === category.id ? 'ring-1 ring-emerald-400 shadow-md transform scale-[1.005] z-10' : ''}
                    `}
                    style={{
                        marginLeft: `${depth * 32}px`, // Increased indentation
                    }}
                    draggable={!isEditing}
                    onDragStart={(e) => onDragStart(e, category)}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                >

                    {/* Active Indicator Strip (Left) */}
                    {focusedNodeId === category.id && (
                        <div className="absolute left-0 top-2 bottom-2 w-1 bg-emerald-400 rounded-r-full"></div>
                    )}

                    {/* Expand/Collapse Toggle */}
                    <button
                        onClick={(e) => { e.stopPropagation(); toggleNode(category.id); }}
                        className={`w-6 h-6 flex items-center justify-center rounded-lg hover:bg-white/10 transition z-10 
                            ${hasChildren ? 'text-zinc-400 group-hover/node:text-emerald-400' : 'invisible'}`}
                    >
                        {isExpanded ? <Icons.ChevronDown /> : <Icons.ChevronRight />}
                    </button>

                    {/* Color Dot & Icon Placeholder */}
                    <div className="relative">
                        <div
                            className="w-3 h-3 rounded-full shadow-[0_0_8px_rgba(0,0,0,0.5)] ring-1 ring-white/20"
                            style={{ backgroundColor: category.color, boxShadow: `0 0 10px ${category.color}60` }}
                        ></div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0 flex items-center justify-between gap-4">
                        {isEditing ? (
                            <div className="flex-1 flex gap-2 items-center animate-fade-in">
                                <input
                                    autoFocus
                                    className="bg-zinc-950 border border-emerald-500 rounded-lg px-3 py-1.5 text-sm text-zinc-100 w-full shadow-xl focus:ring-2 focus:ring-emerald-500/20 outline-none"
                                    value={editForm.name}
                                    onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                                    onKeyDown={e => e.key === 'Enter' && saveEdit()}
                                    onClick={e => e.stopPropagation()}
                                />
                                <button onClick={saveEdit} className="p-1.5 rounded-lg hover:bg-emerald-500/20 text-emerald-400 transition"><Icons.Plus /></button>
                                <button onClick={() => setEditingId(null)} className="p-1.5 rounded-lg hover:bg-red-500/20 text-red-400 transition"><Icons.Close /></button>
                            </div>
                        ) : (
                            <>
                                <div className="flex flex-col min-w-0">
                                    <span className={`font-medium truncate tracking-wide ${depth === 0 ? 'text-base text-zinc-100' : 'text-sm text-zinc-300'} 
                                        ${searchTerm && category.name.toLowerCase().includes(searchTerm.toLowerCase()) ? 'text-emerald-300' : ''}`}>
                                        {category.name}
                                    </span>
                                </div>

                                {/* Right side info */}
                                <div className="flex items-center gap-3">
                                    {/* Fullness Indicator (Clean Pill) */}
                                    {productCount > 0 && (
                                        <div className="flex items-center gap-2 px-2 py-1 bg-zinc-950/50 rounded-md border border-white/5" title={`${productCount} termék`}>
                                            <div className="w-12 h-1 bg-zinc-800 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-emerald-500 rounded-full"
                                                    style={{ width: `${fullnessPercent}%` }}
                                                />
                                            </div>
                                            <span className="text-[10px] font-mono text-zinc-400">
                                                {productCount}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                </div>

                {/* Render Children */}
                {hasChildren && isExpanded && (
                    <div className="relative">
                        {/* Vertical Guide Line for Children Block */}
                        <div
                            className="absolute bg-white/5 w-px"
                            style={{
                                left: `${(depth * 32) + 15}px`,
                                top: '0',
                                bottom: '12px'
                            }}
                        />
                        {children.map(child => (
                            <CategoryNode key={child.id} category={child} depth={depth + 1} />
                        ))}
                    </div>
                )}
            </div>
        );
    };


    return (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-zinc-950/80 backdrop-blur-sm p-6 animate-fade-in"
            onClick={() => setContextMenu(null)}>

            {/* Main Modal Container - Fixed Height to prevent jumping */}
            <div className={`
                flex flex-col bg-zinc-900/90 backdrop-blur-xl border border-white/5 shadow-2xl overflow-hidden transition-all duration-300
                ${isFullScreen ? 'fixed inset-0 w-full h-full rounded-none z-[90]' : 'w-full max-w-6xl h-[85vh] rounded-3xl ring-1 ring-white/10'}
            `}>

                {/* Header */}
                <div className="flex-none px-6 py-4 border-b border-white/5 flex justify-between items-center bg-white/5">
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-emerald-600/10 flex items-center justify-center ring-1 ring-white/10 shadow-lg shadow-emerald-900/20">
                            <span className="text-2xl drop-shadow-sm">🗂️</span>
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-white tracking-wide">Kategória Menedzser</h3>
                            <p className="text-xs text-zinc-400 font-medium">Rendszerezd termékeidet hierarchikusan</p>
                        </div>
                    </div>

                    {/* Toolbar */}
                    <div className="flex items-center gap-2 bg-zinc-950/50 p-1.5 rounded-xl border border-white/5 shadow-inner">
                        <div className="relative group mx-2">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-emerald-400 transition-colors">
                                <Icons.Search />
                            </span>
                            <input
                                type="text"
                                placeholder="Keresés..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                className="bg-zinc-800/50 border border-transparent rounded-lg pl-9 pr-4 py-1.5 text-sm text-zinc-200 focus:outline-none focus:bg-zinc-800 focus:ring-1 focus:ring-emerald-500/50 w-48 transition-all focus:w-64 placeholder-zinc-600"
                            />
                        </div>

                        <div className="w-px h-5 bg-zinc-700 mx-1"></div>

                        <button onClick={expandAll} className="p-2 text-zinc-400 hover:text-emerald-400 hover:bg-emerald-500/10 rounded-lg transition" title="Összes kinyitása">
                            <Icons.FolderOpen />
                        </button>
                        <button onClick={collapseAll} className="p-2 text-zinc-400 hover:text-emerald-400 hover:bg-emerald-500/10 rounded-lg transition" title="Összes becsukása">
                            <Icons.Folder />
                        </button>

                        <div className="w-px h-5 bg-zinc-700 mx-1"></div>

                        <button onClick={() => setIsFullScreen(!isFullScreen)} className="p-2 text-zinc-400 hover:text-white transition rounded-lg hover:bg-white/5">
                            {isFullScreen ? <Icons.Minimize /> : <Icons.Maximize />}
                        </button>
                        <button onClick={onClose} className="p-2 text-zinc-400 hover:text-red-400 transition hover:bg-red-500/10 rounded-lg">
                            <Icons.Close />
                        </button>
                    </div>
                </div>

                {/* Main Content */}
                <div className="flex flex-1 overflow-hidden">

                    {/* Left: Tree View */}
                    <div className="flex-1 overflow-y-auto p-6 bg-zinc-950/30 custom-scrollbar"
                        onClick={() => setContextMenu(null)}>
                        {categories.filter(c => !c.parentId).map(rootCat => (
                            <CategoryNode key={rootCat.id} category={rootCat} />
                        ))}
                        {categories.length === 0 && (
                            <div className="text-center text-zinc-500 mt-10 italic">
                                Még nincsenek kategóriák. Hozz létre egyet jobbra! 👉
                            </div>
                        )}
                    </div>

                    {/* Right: Sidebar / Add Form */}
                    <div className="w-80 border-l border-white/5 bg-zinc-900/50 backdrop-blur-md p-6 flex flex-col gap-6">
                        <div>
                            <h4 className="font-bold text-white mb-4 flex items-center gap-2">
                                <span className="p-1.5 bg-emerald-500/10 rounded-lg"><Icons.Plus /></span> Új hozzáadása
                            </h4>
                            <form onSubmit={handleAdd} className="space-y-4">
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider ml-1">Megnevezés</label>
                                    <input
                                        type="text"
                                        value={newCategoryName}
                                        onChange={(e) => setNewCategoryName(e.target.value)}
                                        className="w-full bg-black/20 border border-white/5 rounded-xl px-4 py-3 text-zinc-100 focus:outline-none focus:border-emerald-500/50 focus:bg-black/40 transition shadow-inner placeholder-zinc-700"
                                        placeholder="Pl. Paprika, Italok..."
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider ml-1">Szülő kategória</label>
                                    <div className="relative">
                                        <select
                                            value={selectedParent || ""}
                                            onChange={(e) => setSelectedParent(e.target.value || null)}
                                            className="w-full appearance-none bg-black/20 border border-white/5 rounded-xl px-4 py-3 text-zinc-300 focus:outline-none focus:border-emerald-500/50 focus:bg-black/40 transition shadow-inner"
                                        >
                                            <option value="">(Nincs - Főkategória)</option>
                                            {categories.map(c => (
                                                <option key={c.id} value={c.id}>{c.name}</option>
                                            ))}
                                        </select>
                                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none opacity-50">
                                            <Icons.ChevronDown />
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider ml-1">Színkód</label>
                                    <div className="flex flex-wrap gap-2 p-3 bg-black/20 rounded-xl border border-white/5 shadow-inner">
                                        {colors.map(color => (
                                            <button
                                                key={color}
                                                type="button"
                                                onClick={() => setSelectedColor(color)}
                                                className={`w-8 h-8 rounded-lg shadow-sm transition-all hover:scale-110 flex items-center justify-center relative ${selectedColor === color ? 'ring-2 ring-white scale-110' : 'opacity-80 hover:opacity-100'}`}
                                                style={{ backgroundColor: color }}
                                            >
                                                {selectedColor === color && <span className="text-white drop-shadow-md"><Icons.Plus /></span>}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 text-white font-bold shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/40 hover:scale-[1.02] active:scale-95 transition-all mt-2 border border-emerald-400/20"
                                >
                                    + Kategória Létrehozása
                                </button>
                            </form>
                        </div>

                        <div className="mt-auto p-4 rounded-xl bg-emerald-900/10 border border-emerald-500/10">
                            <h5 className="text-sm font-bold text-emerald-400 mb-2 flex items-center gap-2">💡 Hasznos Tippek</h5>
                            <ul className="text-xs text-zinc-400 space-y-2 pl-1">
                                <li className="flex gap-2"><span className="text-emerald-500">•</span> Jobb klikk a szerkesztéshez.</li>
                                <li className="flex gap-2"><span className="text-emerald-500">•</span> Drag & Drop az átrendezéshez.</li>
                                <li className="flex gap-2"><span className="text-emerald-500">•</span> Nyilakkal is navigálhatsz.</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>

            {/* Context Menu */}
            {contextMenu && (
                <div
                    className="fixed bg-zinc-800 border border-zinc-700 rounded-lg shadow-2xl py-1 z-[100] min-w-[180px] animate-scale-up origin-top-left"
                    style={{ left: contextMenu.x, top: contextMenu.y }}
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="px-4 py-2 border-b border-white/5 mb-1 bg-zinc-900/50">
                        <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">{contextMenu.category.name}</span>
                    </div>
                    <button
                        onClick={() => {
                            setSelectedParent(contextMenu.nodeId);
                            setContextMenu(null);
                        }}
                        className="w-full text-left px-4 py-2.5 text-sm text-zinc-200 hover:bg-emerald-500/10 hover:text-emerald-400 transition flex items-center gap-3"
                    >
                        <Icons.Plus /> Új alkategória
                    </button>
                    <button
                        onClick={() => {
                            setSelectedParent(contextMenu.nodeId);
                            setContextMenu(null);
                        }}
                        className="w-full text-left px-4 py-2.5 text-sm text-zinc-200 hover:bg-emerald-500/10 hover:text-emerald-400 transition flex items-center gap-3"
                    >
                        <Icons.Plus /> Új alkategória
                    </button>
                    <button
                        onClick={() => startEdit(contextMenu.category)}
                        className="w-full text-left px-4 py-2.5 text-sm text-zinc-200 hover:bg-blue-500/10 hover:text-blue-400 transition flex items-center gap-3"
                    >
                        <Icons.Edit /> Szerkesztés
                    </button>
                    <button
                        onClick={() => {
                            if (confirm(`Törlöd a(z) "${contextMenu.category.name}" kategóriát?`)) {
                                handleDelete(contextMenu.nodeId);
                            }
                        }}
                        className="w-full text-left px-4 py-2.5 text-sm text-red-300 hover:bg-red-500/10 hover:text-red-400 transition flex items-center gap-3 border-t border-white/5 mt-1"
                    >
                        <Icons.Trash /> Törlés
                    </button>
                </div>
            )}
        </div>
    );
}
