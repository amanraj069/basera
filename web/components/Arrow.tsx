import { Icon } from "./icons/Icon";

// The arrow that steps forward when its link or button is hovered.
export function Arrow({ className = "" }: { className?: string }) {
  return (
    <Icon
      name="arrow-right"
      size={16}
      className={`transition-transform duration-150 ease-basera group-hover:translate-x-[2px] ${className}`}
    />
  );
}
