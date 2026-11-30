import { createHashRouter } from 'react-router-dom'
import AppLayout from '../components/AppLayout'
import Onboarding from '../pages/Onboarding'
import Home from '../pages/Home'
import {
  Vaccines,
  DiaryList,
  DiaryForm,
  Timeline,
  GrowthTracker,
  LetterList,
  LetterForm,
  Settings,
  YearReview,
  ToolsHub,
  CareLog,
  Contractions,
  Kicks,
  DueDate,
  Fertility,
  Dose,
  Appointments,
  ChecklistIndex,
  ChecklistDetail,
  GuideList,
  GuideDetail,
  Emergency,
  MedicalCardPage,
  Milestones,
  Foods,
  Summary,
  MomMeds,
  Birth,
  Newborn,
  SyncSettings,
  SyncSetup,
  SyncLink,
} from './lazyPages'

// Pantallas de sincronización: solo en builds con servidor. La condición es
// literal (no isSyncConfigured()) para que Vite la resuelva al compilar y, sin
// variables, los chunks de sync ni se emitan ni los precachee el service worker.
const SYNC_BUILD = !!(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY)
const syncRoutes = SYNC_BUILD
  ? [
      { path: 'ajustes/sync',          element: <SyncSettings /> },
      { path: 'ajustes/sync/activar',  element: <SyncSetup /> },
      // ?modo=mostrar → QR para el móvil de tu pareja (móvil A); sin modo → unirse (móvil B)
      { path: 'ajustes/sync/vincular', element: <SyncLink /> },
    ]
  : []

export const router = createHashRouter([
  { path: '/onboarding', element: <Onboarding /> },
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true,            element: <Home /> },
      { path: 'vacunas',        element: <Vaccines /> },
      { path: 'diario',         element: <DiaryList /> },
      { path: 'diario/nueva',   element: <DiaryForm /> },
      { path: 'diario/:id',     element: <DiaryForm /> },
      { path: 'timeline',       element: <Timeline /> },
      { path: 'crecimiento',    element: <GrowthTracker /> },
      { path: 'cartas',         element: <LetterList /> },
      { path: 'cartas/nueva',   element: <LetterForm /> },
      { path: 'cartas/:id',     element: <LetterForm /> },
      { path: 'ajustes',        element: <Settings /> },
      ...syncRoutes,
      { path: 'year-review',    element: <YearReview /> },
      { path: 'herramientas',                element: <ToolsHub /> },
      { path: 'herramientas/registro',       element: <CareLog /> },
      { path: 'herramientas/contracciones',  element: <Contractions /> },
      { path: 'herramientas/patadas',        element: <Kicks /> },
      { path: 'herramientas/fecha-parto',    element: <DueDate /> },
      { path: 'herramientas/fertilidad',     element: <Fertility /> },
      { path: 'herramientas/dosis',          element: <Dose /> },
      { path: 'herramientas/citas',          element: <Appointments /> },
      { path: 'herramientas/checklist',      element: <ChecklistIndex /> },
      { path: 'herramientas/checklist/:id',  element: <ChecklistDetail /> },
      { path: 'herramientas/desarrollo',     element: <Milestones /> },
      { path: 'herramientas/alimentos',      element: <Foods /> },
      { path: 'herramientas/resumen',        element: <Summary /> },
      { path: 'herramientas/medicacion',     element: <MomMeds /> },
      { path: 'nacimiento',     element: <Birth /> },
      { path: 'recien-nacido',  element: <Newborn /> },
      { path: 'urgencias',      element: <Emergency /> },
      { path: 'ficha',          element: <MedicalCardPage /> },
      { path: 'guia',           element: <GuideList /> },
      { path: 'guia/:id',       element: <GuideDetail /> },
    ],
  },
])
