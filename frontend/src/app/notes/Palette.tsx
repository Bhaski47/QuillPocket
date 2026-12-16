import { LuCheck } from "react-icons/lu";

export default function Palette({
  value = "default",
  choose,
}: {
  value?: string;
  choose: (color: string) => void;
}) {
  return (
    <div className="palette" role="group" aria-label="Note colour">
      {["default", "lavender", "sage", "sand", "rose", "sky"].map((color) => (
        <button
          type="button"
          key={color}
          aria-label={color + " colour"}
          aria-pressed={(value || "default") === color}
          title={color}
          onClick={() => choose(color)}
        >
          <span data-color={color}>
            {(value || "default") === color && <LuCheck />}
          </span>
        </button>
      ))}
    </div>
  );
}
