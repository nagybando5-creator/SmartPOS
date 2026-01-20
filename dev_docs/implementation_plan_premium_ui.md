# Goal Description
The user finds the current design "terrible" and reported a "jump" bug when interacting with the tree after scrolling. The goal is to implement a truly "Premium" UI and fix the layout instability.

## User Review Required
> [!IMPORTANT]
> I am changing the layout of the Category Manager modal to be **Fixed Height**. This prevents the "jumping" effect caused by the modal resizing and recentering when categories are expanded/collapsed.

## Proposed Changes

### 1. Visual Overhaul (Premium Design)
- **Glassmorphism & Gradients**: Use a subtle dark gradient background for the modal (`bg-gradient-to-br from-zinc-900 to-zinc-950`).
- **Icons**: Replace all Emoji/Unicode icons (`▼`, `▶`, `🌳`, `✏️`) with professional SVG paths (Heroicons style).
- **Row Styling**:
    - Change rows to have a distinct "Card" feel or table-row style with `border-b border-white/5`.
    - Add a subtle left-border accent for the focused/active state.
    - Improve the "Fullness" bar to be a tiny, elegant line at the bottom of the row, or a pill badge.
- **Typography**: Use different font weights for parent vs. child nodes.
- **Header**: Make the header sticky and more prominent.

### 2. Layout & Stability Fix ("Jump" Bug)
- **Fixed Height**: Instead of `max-h-[90vh]`, set a fixed `h-[85vh]` for the modal content logic. This ensures the modal doesn't resize and shift its center position when the tree expands.
- **Stable Scroll**: Ensure the scroll container (`overflow-y-auto`) has a defined height.

### 3. Drag & Drop Visuals
- **Drop Indicator**: Instead of just highlighting the *node*, render a distinct "Insert Line" or "Drop Zone" visual if possible, or at least a very strong border glow (`ring-2 ring-emerald-500`).

## Verification Plan
### Automated Tests
- None (UI visual work).

### Manual Verification
1.  **Jump Test**: Open 50 categories, scroll to bottom, click to expand a node. Verify the modal does NOT move and scroll position is maintained.
2.  **Visual Check**: Verify no emojis are visible (only SVGs).
3.  **DnD Check**: Verify dragging shows a clear target highlights.
