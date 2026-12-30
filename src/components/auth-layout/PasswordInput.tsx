import { forwardRef, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { authInput } from "./styles";

type Props = Omit<ComponentProps<typeof Input>, "type"> & { visible: boolean; onToggle: () => void };

/** Password field with a visibility toggle. Forwards form props to the input. */
const PasswordInput = forwardRef<HTMLInputElement, Props>(({ visible, onToggle, ...props }, ref) => (
  <div className="relative">
    <Input ref={ref} type={visible ? "text" : "password"} className={`${authInput} pr-12`} {...props} />
    <button
      type="button"
      onClick={onToggle}
      className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center text-muted-foreground transition-colors hover:text-primary"
      aria-label={visible ? "Hide password" : "Show password"}
    >
      {visible ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
    </button>
  </div>
));
PasswordInput.displayName = "PasswordInput";

export default PasswordInput;
