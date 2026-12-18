// File: lib/plantilla-mock.ts
// MOCK DATA lang. Papalitan ng API kapag may backend na.
// Ang office_id ay tumutukoy sa MOCK_OFFICES (lib/lgu-mock.ts).

export interface PlantillaItem {
  id: number;
  itemNo: string;
  position: string;
  officeId: number;
  sg: number;
  step: number;
  incumbentId: number | null; // null = Vacant
}

export interface MockEmployee {
  id: number;
  name: string;
}

export const MOCK_EMPLOYEES: MockEmployee[] = [
  { id: 101, name: "Juan Dela Cruz" },
  { id: 102, name: "Maria Santos" },
  { id: 103, name: "Pedro Reyes" },
  { id: 104, name: "Ana Villanueva" },
  { id: 105, name: "Jose Ramos" },
  { id: 106, name: "Liza Garcia" },
  { id: 107, name: "Mark Bautista" },
  { id: 108, name: "Carla Mendoza" },
  { id: 109, name: "Rico Aquino" },
  { id: 110, name: "Tina Navarro" },
];

export const MOCK_PLANTILLA: PlantillaItem[] = [
  {
    id: 1,
    itemNo: "MAYOR-001",
    position: "Municipal Mayor",
    officeId: 1,
    sg: 27,
    step: 1,
    incumbentId: 101,
  },
  {
    id: 2,
    itemNo: "MAYOR-002",
    position: "Administrative Aide IV",
    officeId: 1,
    sg: 4,
    step: 1,
    incumbentId: null,
  },
  {
    id: 3,
    itemNo: "HRMO-001",
    position: "Municipal Government Department Head I",
    officeId: 2,
    sg: 24,
    step: 2,
    incumbentId: 102,
  },
  {
    id: 4,
    itemNo: "HRMO-002",
    position: "Administrative Officer II",
    officeId: 2,
    sg: 11,
    step: 1,
    incumbentId: 108,
  },
  {
    id: 5,
    itemNo: "HRMO-003",
    position: "Administrative Assistant I",
    officeId: 2,
    sg: 7,
    step: 1,
    incumbentId: null,
  },
  {
    id: 6,
    itemNo: "MTO-001",
    position: "Municipal Treasurer",
    officeId: 3,
    sg: 24,
    step: 3,
    incumbentId: 103,
  },
  {
    id: 7,
    itemNo: "MTO-002",
    position: "Revenue Collection Clerk II",
    officeId: 3,
    sg: 8,
    step: 2,
    incumbentId: 109,
  },
  {
    id: 8,
    itemNo: "MACCO-001",
    position: "Municipal Accountant",
    officeId: 4,
    sg: 24,
    step: 1,
    incumbentId: 104,
  },
  {
    id: 9,
    itemNo: "MBO-001",
    position: "Municipal Budget Officer",
    officeId: 5,
    sg: 24,
    step: 1,
    incumbentId: 105,
  },
  {
    id: 10,
    itemNo: "MPDO-001",
    position: "Municipal Planning and Development Coordinator",
    officeId: 6,
    sg: 24,
    step: 1,
    incumbentId: 106,
  },
  {
    id: 11,
    itemNo: "MPDO-002",
    position: "Planning Officer I",
    officeId: 6,
    sg: 11,
    step: 1,
    incumbentId: null,
  },
  {
    id: 12,
    itemNo: "MENRO-001",
    position: "Environmental Management Specialist II",
    officeId: 7,
    sg: 16,
    step: 1,
    incumbentId: 110,
  },
  {
    id: 13,
    itemNo: "MENRO-002",
    position: "Utility Worker I",
    officeId: 7,
    sg: 2,
    step: 1,
    incumbentId: null,
  },
  {
    id: 14,
    itemNo: "ITO-001",
    position: "Information Technology Officer I",
    officeId: 8,
    sg: 19,
    step: 1,
    incumbentId: 107,
  },
];
