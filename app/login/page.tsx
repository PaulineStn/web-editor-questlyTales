import LoginForm from "../features/auth/LoginForm";
import Card from '@mui/material/Card';

export default function LoginPage() {
  return (
    <Card variant="outlined" sx={{ maxWidth: 400, mx: "auto", p: 2 }}>
        <div style={{ paddingTop: "1rem" }}>
            <LoginForm />
        </div>
    </Card>

  );
}
