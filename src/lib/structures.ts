/**
 * 5 ta tuzilma. Seed va bosh sahifa shu ro'yxatdan foydalanadi.
 * MVP'da faqat Bojxona faol; qolganlari UI'da «Tez orada».
 */
export const STRUCTURES = [
  { code: "customs", name: "Bojxona instituti", isActive: true, order: 1 },
  { code: "mvd", name: "Ichki ishlar vazirligi akademiyasi", isActive: false, order: 2 },
  { code: "prosecutor", name: "Huquqni muhofaza qilish akademiyasi", isActive: false, order: 3 },
  { code: "guard", name: "Jamoat xavfsizligi universiteti", isActive: false, order: 4 },
  { code: "emergency", name: "Favqulodda vaziyatlar vazirligi universiteti", isActive: false, order: 5 },
] as const;

export type StructureCode = (typeof STRUCTURES)[number]["code"];
