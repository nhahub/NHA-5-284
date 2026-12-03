// filepath: src/features/auth/pages/LoginPage.tsx
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useSearchParams } from "react-router-dom";
import { isApiError } from "@/api/errors";
import { CenteredCard } from "@/components/layout/CenteredCard";
import { FormField } from "@/components/FormField";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useLogin } from "@/features/auth/hooks";
import { loginSchema, type LoginValues } from "@/features/auth/schemas";
import { APP_NAME } from "@/lib/constants";

function loginErrorMessage(error: unknown): string {
  if (!isApiError(error)) return "Unexpected error.";
  // A 401 from /auth/login means bad credentials, not an expired session.
  return error.status === 401 ? "Invalid email or password." : error.message;
}

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const expired = searchParams.get("reason") === "expired";
  const mutation = useLogin();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = handleSubmit((values) => {
    mutation.mutate({ email: values.email, password: values.password });
  });

  return (
    <CenteredCard>
      <TooltipProvider delayDuration={150}>
        <div className="space-y-6">
          <div className="space-y-1">
            <p className="font-display text-lg font-bold">{APP_NAME}</p>
            <h1 className="text-2xl leading-8">Log in</h1>
            <p className="text-sm text-muted-foreground">Enter your details to access your accounts.</p>
          </div>

          {expired ? (
            <Alert variant="info">
              <AlertDescription>Your session expired. Please log in again.</AlertDescription>
            </Alert>
          ) : null}

          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <FormField id="email" label="Email" error={errors.email?.message}>
              {(control) => (
                <Input {...control} type="email" autoComplete="email" inputMode="email" {...register("email")} />
              )}
            </FormField>

            <FormField
              id="password"
              label="Password"
              error={errors.password?.message}
              labelAction={
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span
                      tabIndex={0}
                      className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Button variant="link" disabled className="h-auto p-0 text-xs">
                        Forgot password?
                      </Button>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>Password reset isn't available yet.</TooltipContent>
                </Tooltip>
              }
            >
              {(control) => <Input {...control} type="password" autoComplete="current-password" {...register("password")} />}
            </FormField>

            {mutation.isError ? (
              <Alert variant="destructive">
                <AlertDescription>{loginErrorMessage(mutation.error)}</AlertDescription>
              </Alert>
            ) : null}

            <Button type="submit" className="w-full" disabled={mutation.isPending}>
              {mutation.isPending ? "Logging in…" : "Log in"}
            </Button>
          </form>

          <p className="text-sm text-muted-foreground">
            New to {APP_NAME}?{" "}
            <Link
              to="/register"
              className="rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Create an account
            </Link>
          </p>
        </div>
      </TooltipProvider>
    </CenteredCard>
  );
}
