/** Small shared form primitives for public forms. */

export function inputCls(error?: string) {
  return `mt-1.5 block w-full rounded-xl border-0 bg-paper px-4 py-3 text-[15px] text-ink ring-1 ring-inset transition placeholder:text-ink/35 focus:bg-white focus:outline-none focus:ring-2 ${
    error ? "ring-rose-400 focus:ring-rose-500" : "ring-black/10 focus:ring-brand-600"
  }`;
}

export function FieldLabel({ htmlFor, children, optional }: { htmlFor?: string; children: React.ReactNode; optional?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="block text-sm font-semibold leading-snug text-ink/85">
      {children}
      {optional && <span className="ml-1.5 font-normal text-ink/45">(optional)</span>}
    </label>
  );
}

export function FieldError({ error }: { error?: string }) {
  if (!error) return null;
  return (
    <p className="mt-1.5 text-sm font-medium text-rose-600" role="alert">
      {error}
    </p>
  );
}

export function Honeypot({ inputRef }: { inputRef: React.Ref<HTMLInputElement> }) {
  return (
    <div className="absolute -left-[9999px]" aria-hidden>
      <label>
        Website <input ref={inputRef} type="text" name="website" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}
