import { AppBar, Toolbar, Typography, Button, Avatar, Box } from "@mui/material";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();

  // Extrae solo el primer nombre
  const firstName = user?.displayName ? user.displayName.split(" ")[0] : "";

  return (
    <AppBar position="static">
      <Toolbar>
        <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
          👨🏻‍💻 Préstamo de Chromebooks 👩🏻‍💻
        </Typography>
        {user && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar src={user.photoURL} alt={user.displayName} />
            <Typography variant="body1">{firstName}</Typography>
            <Button color="inherit" onClick={logout}>Cerrar Sesión</Button>
          </Box>
        )}
      </Toolbar>
    </AppBar>
  );
}