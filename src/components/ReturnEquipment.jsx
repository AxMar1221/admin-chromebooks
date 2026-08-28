import { useState, useEffect } from "react";
import { 
  Box, Paper, Typography, Table, TableBody, TableCell, 
  TableContainer, TableHead, TableRow, Button, Chip, Grid, Alert 
} from "@mui/material";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
import { 
  collection, query, where, onSnapshot, doc, updateDoc, deleteDoc, serverTimestamp 
} from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import { useAuth } from "../context/AuthContext";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import DateNavigator from "./DateNavigator";

export default function ReturnEquipment() {
  const { isAdmin } = useAuth();
  const [selectedDate, setSelectedDate] = useState(dayjs());
  const [activeLoans, setActiveLoans] = useState([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!isAdmin) return;

    const dateStr = selectedDate.format("YYYY-MM-DD");
    const q = query(
      collection(db, "loans"),
      where("date", "==", dateStr)
    );

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const loansData = [];
      const now = dayjs();

      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data();

        // Si han transcurrido 24 horas desde la devolución, eliminar el registro
        if (data.status === "devuelto" && data.returnedAt) {
          const returnedDate = dayjs(data.returnedAt.toDate());
          if (now.diff(returnedDate, "hour") >= 24) {
            deleteDoc(doc(db, "loans", docSnap.id)).catch(console.error);
            return;
          }
        }

        loansData.push({ id: docSnap.id, ...data });
      });

      setActiveLoans(loansData);
    });

    return () => unsubscribe();
  }, [selectedDate, isAdmin]);

  const handleReturn = async (loanId) => {
    try {
      const loanRef = doc(db, "loans", loanId);

      await updateDoc(loanRef, {
        status: "devuelto",
        returnedAt: serverTimestamp()
      });

      setMessage("¡Devolución confirmada! Equipos liberados. El registro se eliminará en 24 horas.");
      setTimeout(() => setMessage(""), 5000);
    } catch (error) {
      console.error("Error al confirmar devolución:", error);
    }
  };

  if (!isAdmin) {
    return (
      <Box sx={{ maxWidth: 600, mx: "auto", mt: 4, px: 2 }}>
        <Alert severity="error">
          🚫 Acceso Denegado: Esta sección es exclusiva para administradores encargados del control de devoluciones.
        </Alert>
      </Box>
    );
  }

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Box sx={{ maxWidth: 1000, mx: "auto", mt: 4, px: 2, mb: 6 }}>
        <Paper elevation={3} sx={{ p: 3, borderRadius: 2 }}>
          <Grid container spacing={2} alignItems="center" sx={{ mb: 3 }}>
            <Grid item xs={12} md={6}>
              <Typography variant="h5" sx={{ fontWeight: "bold" }}>
                🔄 Control y Devolución de Equipos
              </Typography>
            </Grid>
            <Grid item xs={12} md={6}>
              <DateNavigator
                selectedDate={selectedDate}
                onChangeDate={setSelectedDate}
                label="Fecha de consulta"
              />
            </Grid>
          </Grid>

          {message && (
            <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert>
          )}

          <TableContainer component={Paper} variant="outlined">
            <Table>
              <TableHead>
                <TableRow sx={{ backgroundColor: "#fdf2f2" }}>
                  <TableCell><strong>Profesor</strong></TableCell>
                  <TableCell><strong>Carrito</strong></TableCell>
                  <TableCell><strong>Horario(s)</strong></TableCell>
                  <TableCell align="center"><strong>Cantidad</strong></TableCell>
                  <TableCell align="center"><strong>Estado</strong></TableCell>
                  <TableCell align="center"><strong>Acción</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {activeLoans.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center">
                      No hay registros activos ni devoluciones recientes para esta fecha.
                    </TableCell>
                  </TableRow>
                ) : (
                  activeLoans.map((loan) => (
                    <TableRow key={loan.id} hover>
                      <TableCell>{loan.teacherName}</TableCell>
                      <TableCell>{loan.cart}</TableCell>
                      <TableCell>
                        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                          {(loan.schedules || [loan.schedule]).map((s) => (
                            <Chip key={s} label={s} size="small" variant="outlined" />
                          ))}
                        </Box>
                      </TableCell>
                      <TableCell align="center">{loan.quantity}</TableCell>
                      <TableCell align="center">
                        <Chip 
                          label={loan.status === "devuelto" ? "Devuelto" : "En uso"} 
                          color={loan.status === "devuelto" ? "default" : "warning"}
                          size="small"
                        />
                      </TableCell>
                      <TableCell align="center">
                        {loan.status !== "devuelto" ? (
                          <Button
                            variant="contained"
                            color="success"
                            size="small"
                            startIcon={<CheckCircleIcon />}
                            onClick={() => handleReturn(loan.id)}
                          >
                            Confirmar Devolución
                          </Button>
                        ) : (
                          <Typography variant="caption" color="text.secondary">
                            Liberado / Se elimina en 24h
                          </Typography>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      </Box>
    </LocalizationProvider>
  );
}