import { usingDefaultPassword } from "@/lib/admin-auth";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <main>
      <section>
        <div className="wrap" style={{ maxWidth: 420 }}>
          <h1 style={{ marginBottom: 16 }}>Panel de administración</h1>
          {usingDefaultPassword() && <p className="sup">Desarrollo: sin ADMIN_PASSWORD configurada, la contraseña es <b>admin</b>.</p>}
          <LoginForm />
        </div>
      </section>
    </main>
  );
}
