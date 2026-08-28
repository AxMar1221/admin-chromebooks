const SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQymH4LYv9L8zlA5tMWReXb6pj9Jf0032iPjxUNNev5-Ugb1VilWzWu6JUhTw7vRgr12LOfs7u5j2u1/pub?gid=0&single=true&output=csv";

const cleanStr = (str) => {
  if (!str) return "";
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
};

export const fetchLiveInventory = async () => {
  try {
    const response = await fetch(SHEET_CSV_URL, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const csvText = await response.text();

    if (csvText.trim().toLowerCase().startsWith("<html") || csvText.trim().toLowerCase().startsWith("<!doctype")) {
      console.error("❌ El archivo devuelto es HTML. Asegúrate de haber publicado como CSV.");
      return [];
    }

    const lines = csvText.split("\n").map((l) => l.replace(/\r/g, "").trim()).filter(Boolean);
    if (lines.length <= 1) return [];

    const delimiter = lines.slice(0, 5).join("\n").includes(";") ? ";" : ",";
    const rows = lines.map((line) => line.split(delimiter).map((p) => p.replace(/^"|"$/g, "").trim()));
    const header = rows[0].map(cleanStr);

    let colCart = -1, colNum = -1, colBrand = -1, colInv = -1, colSerial = -1, colId = -1, colStatus = -1;

    header.forEach((h, idx) => {
      if (h.includes("carrit")) colCart = idx;
      else if (h.includes("numero") || h === "#" || h.includes("no")) colNum = idx;
      else if (h.includes("marc")) colBrand = idx;
      else if (h.includes("inven")) colInv = idx;
      else if (h.includes("seri") || h.includes("n/s")) colSerial = idx;
      else if (h.includes("identific")) colId = idx;
      else if (h.includes("estad") || h.includes("estat")) colStatus = idx;
    });

    const inventory = [];
    let currentCart = "cart1";

    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      if (!row || row.every((c) => c === "")) continue;

      const cartVal = colCart !== -1 && colCart < row.length ? row[colCart] : "";
      if (cartVal.includes("1")) currentCart = "cart1";
      else if (cartVal.includes("2")) currentCart = "cart2";
      else if (cartVal.includes("3")) currentCart = "cart3";

      let numVal = null;
      if (colNum !== -1 && colNum < row.length) {
        const match = row[colNum].match(/\d+/);
        if (match) numVal = parseInt(match[0], 10);
      }

      if (numVal === null) continue;

      const brand = colBrand !== -1 && colBrand < row.length ? row[colBrand] : "Chromebook";
      const inv = colInv !== -1 && colInv < row.length ? row[colInv] : "S/I";
      const serial = colSerial !== -1 && colSerial < row.length ? row[colSerial] : "S/N";
      const identifier = colId !== -1 && colId < row.length ? row[colId] : `CB-${numVal}`;
      const statusRaw = colStatus !== -1 && colStatus < row.length ? row[colStatus] : "Activo";
      const statusClean = cleanStr(statusRaw);

      if (statusClean === "" || ["act", "disp", "ok"].some((k) => statusClean.includes(k))) {
        inventory.push({
          internalNum: numVal,
          cart: currentCart,
          brand,
          inventory: inv,
          serial,
          identifier,
          status: statusRaw || "Activo"
        });
      }
    }

    return inventory;
  } catch (error) {
    console.error("❌ Error al leer inventario:", error);
    return [];
  }
};