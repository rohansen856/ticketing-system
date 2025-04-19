import { RegisterForm } from "@/components/auth/register-form"

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-heading font-bold text-primary">TicketFlow</h1>
          <p className="text-muted-foreground mt-2">Professional Support System</p>
        </div>
        <RegisterForm />
      </div>
    </div>
  )
}
