import { useState } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Login from "./components/Login";
import LoanForm from "./components/LoanForm";
import DayAvailability from "./components/DayAvailability";
import ReturnEquipment from "./components/ReturnEquipment";
import FooterApp from "./components/FooterApp"; // 1. Importamos el Footer
import { Container, CssBaseline, Tabs, Tab, Box, ThemeProvider, createTheme } from "@mui/material";
import { red } from "@mui/material/colors";

const theme = createTheme({
  palette: {
    primary: {
      main: red[700],
      light: red[400],
      dark: red[900],
    },
  },
});

function MainContent() {
  const { user, isAdmin } = useAuth();
  const [tabValue, setTabValue] = useState(0);

  if (!user) return <Login />;

  return (
    <Box sx={{ flex: 1, mb: 4 }}>
      <Box sx={{ borderBottom: 1, borderColor: "divider", mt: 2 }}>
        <Tabs 
          value={tabValue} 
          onChange={(e, newValue) => setTabValue(newValue)} 
          centered
          textColor="primary"
          indicatorColor="primary"
        >
          <Tab label="Solicitar Préstamo" />
          <Tab label="Ver Disponibilidad del Día" />
          {isAdmin && <Tab label="Devoluciones (Admin)" />}
        </Tabs>
      </Box>

      {tabValue === 0 && <LoanForm />}
      {tabValue === 1 && <DayAvailability />}
      {tabValue === 2 && isAdmin && <ReturnEquipment />}
    </Box>
  );
}

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <AuthProvider>
        <CssBaseline />
        {/* Estructura para que el Footer siempre esté al final de la pantalla */}
        <Box sx={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
          <Navbar />
          <Container component="main" sx={{ flex: 1 }}>
            <MainContent />
          </Container>
          <FooterApp /> {/* 2. Agregamos el Footer al final */}
        </Box>
      </AuthProvider>
    </ThemeProvider>
  );
}