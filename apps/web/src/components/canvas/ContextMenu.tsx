"use client";

type MenuItem =
  | { type: "action"; id: string; label: string; danger?: boolean; disabled?: boolean }
  | { type: "separator" };

type Props = {
  x: number;
  y: number;
  items: MenuItem[];
  onSelect: (id: string) => void;
  onClose: () => void;
};

export function ContextMenu({ x, y, items, onSelect, onClose }: Props) {
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} onContextMenu={(e) => e.preventDefault()} />
      <ul
        className="fixed z-50 min-w-[180px] rounded-md border border-neutral-700 bg-neutral-900 py-1 shadow-xl"
        style={{ left: x, top: y }}
        onClick={(e) => e.stopPropagation()}
      >
        {items.map((item, i) =>
          item.type === "separator" ? (
            <li key={`sep-${i}`} className="my-1 border-t border-neutral-800" />
          ) : (
            <li key={item.id}>
              <button
                type="button"
                disabled={item.disabled}
                className={`block w-full px-3 py-1.5 text-left text-sm disabled:opacity-40 ${
                  item.danger ? "text-red-400 hover:bg-red-950/50" : "text-neutral-200 hover:bg-neutral-800"
                }`}
                onClick={() => {
                  if (!item.disabled) {
                    onSelect(item.id);
                    onClose();
                  }
                }}
              >
                {item.label}
              </button>
            </li>
          ),
        )}
      </ul>
    </>
  );
}
