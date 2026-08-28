import { Box, IconButton, Link, Typography, Avatar } from "@mui/material";
import { GitHub, WhatsApp } from "@mui/icons-material";

export const FooterApp = () => {
  const currentYear = new Date().getFullYear();

  return (
    <Box 
      component="footer" 
      sx={{ 
        py: 2.5, 
        px: 2, 
        mt: "auto", 
        borderTop: "1px solid", 
        borderColor: "divider",
        backgroundColor: (theme) => theme.palette.background.paper,
      }}
    >
      <Box 
        sx={{ 
          display: "flex", 
          flexDirection: { xs: "column", sm: "row" }, 
          alignItems: "center", 
          justifyContent: "space-between",
          maxWidth: 1000,
          mx: "auto",
          gap: 2
        }}
      >
        {/* Foto y Nombre del Profesor */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Avatar 
            src="https://avatars.githubusercontent.com/u/85906328?v=4" 
            alt="Profe Tachi" 
            sx={{ width: 36, height: 36 }}
          />
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
            Profe Tachi
          </Typography>
        </Box>

        {/* Derechos Reservados */}
        <Typography variant="body2" color="text.secondary" align="center">
          &copy; {currentYear} Todos los derechos reservados.
        </Typography>

        {/* Iconos de Contacto */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
          <Link 
            href="https://github.com/AxMar1221" 
            target="_blank" 
            rel="noopener noreferrer"
            underline="none"
          >
            <IconButton aria-label="GitHub" size="small" sx={{ color: "text.primary" }}>
              <GitHub fontSize="small" />
            </IconButton>
          </Link>

          <Link 
            href="https://wa.me/522222592173?text=Hola%20Tachi%20quiero%20ponerme%20en%20contacto%20contigo" 
            target="_blank" 
            rel="noopener noreferrer"
            underline="none"
          >
            <IconButton aria-label="WhatsApp" size="small" sx={{ color: "#25D366" }}>
              <WhatsApp fontSize="small" />
            </IconButton>
          </Link>
        </Box>
      </Box>
    </Box>
  );
};

export default FooterApp;