import { useState, useEffect } from "react";
import { 
  Box, Paper, Typography, Grid, TextField, MenuItem, Button, 
  FormControlLabel, Checkbox, Alert, CircularProgress, Table, 
  TableBody, TableCell, TableContainer, TableHead, TableRow, 
  Chip, Divider, Dialog, DialogTitle, DialogContent, DialogActions 
} from "@mui/material";
import SendIcon from "@mui/icons-material/Send";
import PrintIcon from "@mui/icons-material/Print";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import { collection, addDoc, query, where, getDocs, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import { useAuth } from "../context/AuthContext";
import { fetchLiveInventory } from "../services/sheetsService";

const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyHHqePWC3Pm8vAUsppA1nlScqhYdUn7RCKgWmp7VJdONEfehxO455jEb0AFfmUijDETQ/exec";

const SCHEDULE_OPTIONS = [
  "07:00 - 07:50", "07:50 - 08:40", "09:10 - 10:00",
  "10:00 - 10:50", "11:20 - 12:10", "12:10 - 13:00",
  "13:20 - 14:10", "14:10 - 15:00"
];

const CARTS_INFO = [
  { id: "cart1", label: "Carrito 1 - Móvil (32 equipos)", capacity: 32 },
  { id: "cart2", label: "Carrito 2 - Fijo (30 equipos)", capacity: 30 },
  { id: "cart3", label: "Carrito 3 - Fijo (30 equipos)", capacity: 30 }
];

const getCartNumber = (str) => {
  if (!str) return null;
  const match = String(str).match(/\d+/);
  return match ? match[0] : null;
};

const getTodayString = () => {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
};

export default function LoanForm() {
  const { user } = useAuth();
  const [cart, setCart] = useState("cart1");
  const [date, setDate] = useState(getTodayString());
  const [schedules, setSchedules] = useState([]);
  const [quantity, setQuantity] = useState(1);

  const [liveInventory, setLiveInventory] = useState([]);
  const [loadingInventory, setLoadingInventory] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [ticketData, setTicketData] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const loadInventory = async () => {
      setLoadingInventory(true);
      try {
        const data = await fetchLiveInventory();
        setLiveInventory(data || []);
      } catch (err) {
        console.error("Error al cargar inventario:", err);
      } finally {
        setLoadingInventory(false);
      }
    };
    loadInventory();
  }, []);

  const handleScheduleChange = (sch) => {
    setSchedules((prev) => prev.includes(sch) ? prev.filter((s) => s !== sch) : [...prev, sch]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!date || schedules.length === 0 || quantity < 1) {
      setError("Por favor completa los campos requeridos.");
      return;
    }

    setSubmitting(true);

    try {
      const targetCartNum = getCartNumber(cart);
      const cartObj = CARTS_INFO.find((c) => c.id === cart) || CARTS_INFO[0];
      const capacity = cartObj.capacity || 30;

      // 1. Consultar préstamos activos en la fecha
      const q = query(
        collection(db, "loans"),
        where("date", "==", date),
        where("status", "==", "prestado")
      );
      const querySnapshot = await getDocs(q);

      let totalOccupiedCount = 0;
      const occupiedNums = new Set();

      querySnapshot.forEach((docSnap) => {
        const loan = docSnap.data();
        if (getCartNumber(loan.cart) === targetCartNum) {
          const hasOverlap = loan.schedules && loan.schedules.some((sch) => schedules.includes(sch));
          if (hasOverlap) {
            const qty = Number(loan.quantity) || (loan.assignedItems ? loan.assignedItems.length : 0);
            totalOccupiedCount += qty;

            if (loan.assignedItems && Array.isArray(loan.assignedItems)) {
              loan.assignedItems.forEach((item) => {
                const num = typeof item === "object" 
                  ? Number(item.internalNum || item["# Numero"] || item.num) 
                  : Number(item);
                if (!isNaN(num) && num > 0) occupiedNums.add(num);
              });
            }
          }
        }
      });

      if (occupiedNums.size < totalOccupiedCount) {
        for (let i = 1; i <= capacity; i++) {
          if (occupiedNums.size >= totalOccupiedCount) break;
          occupiedNums.add(i);
        }
      }

      // 2. Construir la lista de equipos asegurando mapeo completo desde Google Sheets
      const fullCartItems = [];
      for (let i = 1; i <= capacity; i++) {
        const liveItem = liveInventory.find((inv) => {
          const invCartNum = getCartNumber(inv.cart || inv.Carrito);
          const invNum = Number(inv.internalNum || inv["# Numero"] || inv.Numero || inv.num || inv.id);
          return invCartNum === targetCartNum && invNum === i;
        });

        if (liveItem) {
          fullCartItems.push({
            internalNum: i,
            brand: liveItem.brand || liveItem.Marca || "Asus",
            inventory: liveItem.inventory || liveItem.Inventario || `INV-C${targetCartNum}-${String(i).padStart(2, "0")}`,
            serial: liveItem.serial || liveItem["Número de Serie"] || liveItem.NumeroDeSerie || `SN-C${targetCartNum}-${String(i).padStart(2, "0")}`,
            identifier: liveItem.identifier || liveItem.Identificador || `CB-${String(i).padStart(3, "0")}-Asus`,
            status: liveItem.status || liveItem.Estado || "Activo",
            cart: cart
          });
        } else {
          fullCartItems.push({
            internalNum: i,
            brand: "Asus",
            inventory: `INV-C${targetCartNum}-${String(i).padStart(2, "0")}`,
            serial: `SN-C${targetCartNum}-${String(i).padStart(2, "0")}`,
            identifier: `CB-${String(i).padStart(3, "0")}-Asus`,
            status: "Activo",
            cart: cart
          });
        }
      }

      // 3. Filtrar equipos disponibles
      const availableItems = fullCartItems.filter((item) => !occupiedNums.has(item.internalNum));

      if (availableItems.length < Number(quantity)) {
        setError(`🚫 Solo hay ${availableItems.length} equipos disponibles en ese horario.`);
        setSubmitting(false);
        return;
      }

      // 4. Tomar los N equipos solicitados
      const assignedItems = availableItems.slice(0, Number(quantity));

      const newLoan = {
        teacherName: user?.displayName || user?.email?.split("@")[0] || "Profesor",
        teacherEmail: user?.email || "",
        cart,
        schedules,
        date,
        quantity: Number(quantity),
        assignedItems,
        status: "prestado",
        createdAt: serverTimestamp()
      };

      const docRef = await addDoc(collection(db, "loans"), newLoan);
      const folio = `TCK-${docRef.id.substring(0, 8).toUpperCase()}`;

      if (GOOGLE_SCRIPT_URL) {
        fetch(GOOGLE_SCRIPT_URL, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain" },
          body: JSON.stringify({
            folio,
            teacherEmail: user?.email,
            teacherName: user?.displayName || user?.email?.split("@")[0] || "Profesor",
            date,
            schedules,
            cart: CARTS_INFO.find((c) => c.id === cart)?.label || cart,
            assignedItems
          })
        }).catch((err) => console.error("Error al invocar Script:", err));
      }

      setTicketData({ folio, ...newLoan });
      setSuccess("¡Préstamo registrado exitosamente!");
      setSchedules([]);
      setQuantity(1);
    } catch (err) {
      console.error(err);
      setError("Ocurrió un error al registrar el préstamo.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInventory) {
    return (
      <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", mt: 6, gap: 2 }}>
        <CircularProgress color="primary" />
        <Typography variant="body1">Cargando inventario...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 800, mx: "auto", mt: 4, px: 2, mb: 6 }}>
      {/* CSS para formatear la impresión limpia del ticket */}
      <style>
        {`
          @media print {
            body * {
              visibility: hidden;
            }
            .printable-dialog, .printable-dialog * {
              visibility: visible;
            }
            .printable-dialog {
              position: absolute;
              left: 0;
              top: 0;
              width: 100%;
              box-shadow: none !important;
            }
            .no-print {
              display: none !important;
            }
            .MuiTableCell-root {
              padding: 4px 8px !important;
              font-size: 11px !important;
              white-space: nowrap !important;
            }
          }
        `}
      </style>

      <Paper elevation={3} sx={{ p: 4, borderRadius: 2 }}>
        <Typography variant="h5" sx={{ fontWeight: "bold", mb: 2, color: "primary.main" }}>
          💻 Solicitud de Préstamo
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 3 }}>{success}</Alert>}

        <Box component="form" onSubmit={handleSubmit}>
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <TextField select fullWidth label="Carrito" value={cart} onChange={(e) => setCart(e.target.value)}>
                {CARTS_INFO.map((option) => (
                  <MenuItem key={option.id} value={option.id}>{option.label}</MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth type="date" label="Fecha de Uso"
                slotProps={{ inputLabel: { shrink: true } }}
                value={date} onChange={(e) => setDate(e.target.value)} required
              />
            </Grid>

            <Grid item xs={12}>
              <Typography variant="subtitle2" sx={{ fontWeight: "bold", mb: 1 }}>Horarios:</Typography>
              <Grid container spacing={1}>
                {SCHEDULE_OPTIONS.map((sch) => (
                  <Grid item xs={12} sm={6} md={3} key={sch}>
                    <FormControlLabel
                      control={<Checkbox checked={schedules.includes(sch)} onChange={() => handleScheduleChange(sch)} />}
                      label={sch}
                    />
                  </Grid>
                ))}
              </Grid>
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth type="number" label="Cantidad"
                slotProps={{ htmlInput: { min: 1, max: 35 } }}
                value={quantity} onChange={(e) => setQuantity(e.target.value)} required
              />
            </Grid>

            <Grid item xs={12}>
              <Button type="submit" variant="contained" size="large" fullWidth disabled={submitting} startIcon={<SendIcon />}>
                {submitting ? "Verificando..." : "Confirmar y Asignar Equipos"}
              </Button>
            </Grid>
          </Grid>
        </Box>
      </Paper>

      <Dialog 
        open={Boolean(ticketData)} 
        onClose={() => setTicketData(null)} 
        maxWidth="md" 
        fullWidth
        PaperProps={{ className: "printable-dialog" }}
      >
        {ticketData && (
          <>
            <DialogTitle sx={{ backgroundColor: "#fdf2f2", display: "flex", alignItems: "center", gap: 1 }}>
              <CheckCircleOutlinedIcon color="success" />
              <Typography variant="h6" sx={{ fontWeight: "bold" }}>
                Ticket Digital - Folio: {ticketData.folio}
              </Typography>
            </DialogTitle>
            <DialogContent dividers>
              <Box sx={{ mb: 2 }}>
                <Typography variant="body1"><strong>Profesor:</strong> {ticketData.teacherName} ({ticketData.teacherEmail})</Typography>
                <Typography variant="body1"><strong>Fecha:</strong> {ticketData.date}</Typography>
                <Typography variant="body1">
                  <strong>Horarios:</strong> {ticketData.schedules.map((s) => <Chip key={s} label={s} size="small" sx={{ mr: 0.5 }} />)}
                </Typography>
                <Typography variant="body1"><strong>Total:</strong> {ticketData.quantity} equipos</Typography>
              </Box>

              <Divider sx={{ my: 2 }} />

              <Typography variant="subtitle1" sx={{ fontWeight: "bold", mb: 1.5 }}>
                📋 Equipos Asignados:
              </Typography>

              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ backgroundColor: "#fafafa" }}>
                      <TableCell align="center"><strong># Numero</strong></TableCell>
                      <TableCell><strong>Marca</strong></TableCell>
                      <TableCell><strong>Inventario</strong></TableCell>
                      <TableCell><strong>Número de Serie</strong></TableCell>
                      <TableCell><strong>Identificador</strong></TableCell>
                      <TableCell align="center"><strong>Estado</strong></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {ticketData.assignedItems.map((item, index) => (
                      <TableRow key={item.internalNum || index}>
                        <TableCell align="center"><strong>{item.internalNum}</strong></TableCell>
                        <TableCell>{item.brand}</TableCell>
                        <TableCell>{item.inventory}</TableCell>
                        <TableCell><code>{item.serial}</code></TableCell>
                        <TableCell><code>{item.identifier}</code></TableCell>
                        <TableCell align="center">
                          <Chip 
                            label={item.status} 
                            size="small" 
                            color={item.status === "Activo" || item.status === "Disponible" ? "success" : "default"} 
                            variant="outlined" 
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </DialogContent>
            <DialogActions className="no-print" sx={{ p: 2, justifyContent: "space-between" }}>
              <Button variant="outlined" startIcon={<PrintIcon />} onClick={() => window.print()}>
                Imprimir / Guardar PDF
              </Button>
              <Button variant="contained" onClick={() => setTicketData(null)}>
                Cerrar Ticket
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
}