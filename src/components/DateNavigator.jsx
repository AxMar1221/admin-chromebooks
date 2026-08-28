import { Box, IconButton, Tooltip } from "@mui/material";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import ArrowBackIosNewIcon from "@mui/icons-material/ArrowBackIosNew";
import ArrowForwardIosIcon from "@mui/icons-material/ArrowForwardIos";

export default function DateNavigator({ selectedDate, onChangeDate, label = "Fecha" }) {
  const handlePrevDay = () => {
    onChangeDate(selectedDate.subtract(1, "day"));
  };

  const handleNextDay = () => {
    onChangeDate(selectedDate.add(1, "day"));
  };

  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
      <Tooltip title="Día anterior">
        <IconButton onClick={handlePrevDay} color="primary">
          <ArrowBackIosNewIcon fontSize="small" />
        </IconButton>
      </Tooltip>

      <DatePicker
        label={label}
        value={selectedDate}
        onChange={(newDate) => newDate && onChangeDate(newDate)}
        slotProps={{ textField: { size: "small", fullWidth: true } }}
      />

      <Tooltip title="Día siguiente">
        <IconButton onClick={handleNextDay} color="primary">
          <ArrowForwardIosIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Box>
  );
}