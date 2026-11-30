/** Video sahnalari joylashuvlari: AI shulardan birini tanlaydi, pleyer mos fon chizadi. */
export const LOCATIONS = ["BORDER", "AIRPORT", "SEAPORT", "RAILWAY", "CUSTOMS_OFFICE", "WAREHOUSE", "ROAD"] as const;
export type Location = (typeof LOCATIONS)[number];

export const LOCATION_LABEL: Record<Location, string> = {
  BORDER: "Chegara o'tkazish punkti",
  AIRPORT: "Aeroport",
  SEAPORT: "Dengiz porti",
  RAILWAY: "Temir yo'l stansiyasi",
  CUSTOMS_OFFICE: "Bojxona idorasi",
  WAREHOUSE: "Bojxona ombori",
  ROAD: "Avtomobil yo'li posti",
};
