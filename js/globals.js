// Expose React hooks and helpers to window for global access across split files
window.useState = React.useState;
window.useEffect = React.useEffect;
window.useMemo = React.useMemo;
window.useCallback = React.useCallback;
window.useRef = React.useRef;
window.createRoot = ReactDOM.createRoot;
window.Fragment = React.Fragment;

// Helper for formatting currency globally
window.formatHuf = (value) => {
    if (typeof value !== 'number' || isNaN(value)) return "0 Ft";
    try {
        return value.toLocaleString("hu-HU", { style: "currency", currency: "HUF", maximumFractionDigits: 0 });
    } catch (e) {
        return value + " Ft";
    }
};

// Global helper for simple ID generation
window.generateId = () => {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
};
