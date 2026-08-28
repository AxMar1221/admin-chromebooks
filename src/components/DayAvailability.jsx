import { useState, useEffect } from "react";
import {
  Box, Paper, Typography, Grid, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Chip,
  LinearProgress, Button
} from "@mui/material";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import DateNavigator from "./DateNavigator";

export const CARTS_INFO = [
  { id: "cart1", name: "Carrito 1 - Móvil", capacity: 32 },
  { id: "cart2", name: "Carrito 2 - Fijo", capacity: 30 },
  { id: "cart3", name: "Carrito 3 - Fijo", capacity: 30 }
];

const SCHEDULE_OPTIONS = [
  "07:00 - 07:50", "07:50 - 08:40", "09:10 - 10:00",
  "10:00 - 10:50", "11:20 - 12:10", "12:10 - 13:00",
  "13:20 - 14:10", "14:10 - 15:00"
];

const getCartIdKey = (str) => {
  if (!str) return null;
  const match = String(str).match(/\d+/);
  return match ? `cart${match[0]}` : null;
};

export default function Availability() {
  const [selectedDate, setSelectedDate] = useState(dayjs());
  const [loading, setLoading] = useState(true);
  const [occupancyMap, setOccupancyMap] = useState({});

  useEffect(() => {
    setLoading(true);
    const dateStr = selectedDate.format("YYYY-MM-DD");

    const q = query(
      collection(db, "loans"),
      where("date", "==", dateStr),
      where("status", "==", "prestado")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const newMap = { cart1: {}, cart2: {}, cart3: {} };

      snapshot.forEach((docSnap) => {
        const loan = docSnap.data();
        const cartKey = getCartIdKey(loan.cart);
        const count = Number(loan.quantity) || (loan.assignedItems ? loan.assignedItems.length : 0);

        if (cartKey && newMap[cartKey] && loan.schedules && Array.isArray(loan.schedules)) {
          loan.schedules.forEach((sch) => {
            newMap[cartKey][sch] = (newMap[cartKey][sch] || 0) + count;
          });
        }
      });

      setOccupancyMap(newMap);
      setLoading(false);
    }, (err) => {
      console.error("Error al escuchar disponibilidad:", err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [selectedDate]);

  const getAvailabilityStatus = (available, capacity) => {
    if (available === 0) return { label: "Agotado", color: "error" };
    if (available < capacity) return { label: `${available} libres`, color: "warning" };
    return { label: `${available} libres`, color: "success" };
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Box sx={{ maxWidth: 1100, mx: "auto", mt: 4, px: 2, mb: 6 }}>
        <Paper elevation={3} sx={{ p: 3, borderRadius: 2, mb: 4 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={6}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                <EventAvailableIcon color="primary" sx={{ fontSize: 32 }} />
                <Typography variant="h5" sx={{ fontWeight: "bold", color: "primary.main" }}>
                  Consulta de Disponibilidad
                </Typography>
              </Box>
            </Grid>

            <Grid item xs={12} md={6}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, justifyContent: { md: "flex-end" } }}>
                <DateNavigator
                  selectedDate={selectedDate}
                  onChangeDate={setSelectedDate}
                  label="Fecha a consultar"
                />
                <Button 
                  variant="outlined" 
                  onClick={() => setSelectedDate(dayjs())}
                  sx={{ height: 40, px: 2 }}
                >
                  Hoy
                </Button>
              </Box>
            </Grid>
          </Grid>
        </Paper>

        <Paper elevation={3} sx={{ borderRadius: 2, overflow: "hidden" }}>
          {loading && <LinearProgress color="primary" />}
          <TableContainer>
            <Table sx={{ minWidth: 650 }}>
              <TableHead sx={{ backgroundColor: "#f5f5f5" }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: "bold" }}>Horario</TableCell>
                  {CARTS_INFO.map((cart) => (
                    <TableCell key={cart.id} align="center" sx={{ fontWeight: "bold" }}>
                      {cart.name}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {SCHEDULE_OPTIONS.map((sch) => (
                  <TableRow key={sch} hover>
                    <TableCell sx={{ fontWeight: 500 }}>{sch}</TableCell>
                    {CARTS_INFO.map((cart) => {
                      const occupied = occupancyMap[cart.id]?.[sch] || 0;
                      const available = Math.max(0, cart.capacity - occupied);
                      const status = getAvailabilityStatus(available, cart.capacity);

                      return (
                        <TableCell key={cart.id} align="center">
                          <Chip
                            label={status.label}
                            color={status.color}
                            size="small"
                            sx={{ fontWeight: "bold", minWidth: 100 }}
                          />
                          <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: 0.5 }}>
                            {occupied} prestados
                          </Typography>
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      </Box>
    </LocalizationProvider>
  );
}