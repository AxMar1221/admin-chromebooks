import { Box, Button, Typography, Paper } from "@mui/material";
import GoogleIcon from "@mui/icons-material/Google";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { loginWithGoogle } = useAuth();

  return (
    <Box sx={{ display: "flex", justifyContent: "center", mt: 8 }}>
      <Paper elevation={3} sx={{ p: 4, textAlign: "center", maxWidth: 400 }}>
        <Typography variant="h5" gutterBottom>
          Acceso Docentes
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Inicia sesión con tu cuenta institucional para solicitar equipos.
        </Typography>
        <Button
          variant="contained"
          startIcon={<GoogleIcon />}
          onClick={loginWithGoogle}
          fullWidth
        >
          Iniciar sesión con Google 
        </Button>
      </Paper>
    </Box>
  );
}