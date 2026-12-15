"use client";
import { useActionState, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { changeOrder, configure, emitBatch, type Result } from "./actions";
import { LoaderCircle } from "lucide-react";
export function Action({
  children,
  id,
  revision,
  operation,
  submit,
  kind = "order",
  disabled = false,
}: {
  children?: ReactNode;
  id?: string;
  revision?: number;
  operation?: string;
  submit: string;
  kind?: "order" | "settings" | "batch";
  disabled?: boolean;
}) {
  const [state, action, pending] = useActionState<Result, FormData>(
    kind === "order" ? changeOrder : kind === "batch" ? emitBatch : configure,
    { message: "" },
  );
  const router = useRouter();
  const [tooLarge, setTooLarge] = useState(false);
  useEffect(() => {
    if (state.href) {
      router.push(state.href);
    }
  }, [router, state]);
  return (
    <form
      action={action}
      className="rv-form"
      onSubmit={(event) => {
        const files = Array.from(
          new FormData(event.currentTarget).values(),
        ).filter((v): v is File => v instanceof File);
        const max = location.hostname === "127.0.0.1" ? 11500000 : 3850000;
        const invalid =
          files.some((f) => f.size > 3000000) ||
          files.reduce((sum, f) => sum + f.size, 0) > max;
        setTooLarge(invalid);
        if (invalid) event.preventDefault();
      }}
    >
      {tooLarge && (
        <p role="alert" className="rv-alert">
          Use arquivos fictícios de até 3 MB cada. Na versão online, envie no
          máximo 3,8 MB no total ou escolha os exemplos.
        </p>
      )}
      {id && (
        <>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="revision" value={revision} />
          <input type="hidden" name="operation" value={operation} />
        </>
      )}
      {children}
      {state.message && (
        <p
          className={state.ok ? "rv-success" : "rv-alert"}
          role={state.ok ? "status" : "alert"}
        >
          {state.message}
        </p>
      )}
      <button className="button" type="submit" disabled={disabled || pending}>
        {pending && <LoaderCircle size={16} />}
        {pending ? "Salvando…" : submit}
      </button>
    </form>
  );
}
export function Upload({
  name = "file",
  label,
  accept = ".pdf",
  sample = false,
}: {
  name?: string;
  label: string;
  accept?: string;
  sample?: boolean;
}) {
  return (
    <div className="rv-upload">
      <label>
        {label}
        <input aria-label={label} type="file" name={name} accept={accept} />
      </label>
      <label className="rv-check">
        <input
          type="checkbox"
          name={name + "-sample"}
          defaultChecked={sample}
        />
        Usar exemplo fictício se não anexar arquivo
      </label>
    </div>
  );
}
