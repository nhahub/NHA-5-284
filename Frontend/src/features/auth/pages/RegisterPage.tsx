// filepath: src/features/auth/pages/RegisterPage.tsx
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { isApiError } from "@/api/errors";
import { CenteredCard } from "@/components/layout/CenteredCard";
import { FormField } from "@/components/FormField";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRegister } from "@/features/auth/hooks";
import { registerSchema, type RegisterValues } from "@/features/auth/schemas";
import { APP_NAME } from "@/lib/constants";

export function RegisterPage() {
  const navigate = useNavigate();
  const mutation = useRegister();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: "", password: "", confirmPassword: "" },
  });

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    // Only email and password are sent; the backend lowercases the email.
    mutation.mutate(
      { email: values.email, password: values.password },
      {
        onSuccess: (outcome) => {
          // "logged_in": PublicOnlyRoute redirects once the session exists, so nothing to do here.
          if (outcome === "login_failed") {
            toast.success("Account created. Please log in.");
            navigate("/login", { replace: true });
          }
        },
        onError: (error) => {
          if (isApiError(error) && error.status === 409) {
            setError("email", { type: "server", message: "An account with this email already exists." });
            return;
          }
          setFormError(error.message);
        },
      },
    );
  });

  return (
    <CenteredCard>
      <div className="space-y-6">
        <div className="space-y-1">
          <p className="font-display text-lg font-bold">{APP_NAME}</p>
          <h1 className="text-2xl leading-8">Create your account</h1>
          <p className="text-sm text-muted-foreground">Open EGP accounts and send money in minutes.</p>
        </div>

        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <FormField id="email" label="Email" error={errors.email?.message}>
            {(control) => (
              <Input {...control} type="email" autoComplete="email" inputMode="email" {...register("email")} />
            )}
          </FormField>

          <FormField id="password" label="Password" hint="At least 8 characters." error={errors.password?.message}>
            {(control) => <Input {...control} type="password" autoComplete="new-password" {...register("password")} />}
          </FormField>

          <FormField id="confirmPassword" label="Confirm password" error={errors.confirmPassword?.message}>
            {(control) => (
              <Input {...control} type="password" autoComplete="new-password" {...register("confirmPassword")} />
            )}
          </FormField>

          {formError !== null ? (
            <Alert variant="destructive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          ) : null}

          <Button type="submit" className="w-full" disabled={mutation.isPending}>
            {mutation.isPending ? "Creating account…" : "Create account"}
          </Button>
        </form>

        <p className="text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link
            to="/login"
            className="rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Log in
          </Link>
        </p>
      </div>
    </CenteredCard>
  );
}
