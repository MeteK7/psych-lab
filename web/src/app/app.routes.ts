import { Routes } from '@angular/router';

import { SessionPage } from './flow/session-page';
import { AboutPage } from './pages/about/about-page';
import { AreaPage } from './pages/area/area-page';
import { ExperimentPage } from './pages/experiment/experiment-page';
import { HomePage } from './pages/home/home-page';
import { RecordsPage } from './pages/records/records-page';
import type { LabGuidePage } from './pages/lab/guide/lab-guide-page';
import { exerciseAvailable, inBooth, notInBooth } from './shared/access';
import { leavingExercise } from './shared/guide-visit';

export const routes: Routes = [
  { path: '', component: HomePage, title: 'Home' },
  // Wide: an area's cards use the window's width, four to a row when they fit (app.css, main.wide).
  { path: 'areas/:id', component: AreaPage, title: 'Area', data: { wide: true } },
  { path: 'experiment', component: ExperimentPage, title: 'My experiment', canActivate: [notInBooth] },
  { path: 'records', component: RecordsPage, title: 'My records', canActivate: [notInBooth] },
  { path: 'about', component: AboutPage, title: 'About' },
  {
    path: 'session',
    component: SessionPage,
    title: 'Exercise',
    canActivate: [exerciseAvailable],
    // Only asks when a conversation with the Guide is open behind the exercise.
    canDeactivate: [leavingExercise],
    resolve: { booth: inBooth },
  },
  {
    path: 'not-available',
    loadComponent: () => import('./pages/not-available/not-available-page').then((m) => m.NotAvailablePage),
    title: 'Not available',
  },
  // The Visual Lab: development build only (the page checks), loaded on demand.
  {
    path: 'lab/parity',
    loadComponent: () => import('./pages/lab/lab-parity-page').then((m) => m.LabParityPage),
    title: 'Rendering parity',
    canActivate: [notInBooth],
  },
  // Prototypes for "Not enough to go on" (CS3): Lab only, development build only (the page checks).
  {
    path: 'lab/candidates',
    loadComponent: () => import('./pages/lab/lab-candidates-page').then((m) => m.LabCandidatesPage),
    title: 'Visual prototypes: Not enough to go on',
    canActivate: [notInBooth],
  },
  // Milestone A (2026-11-30): what happened and what might explain it, as scenes. Lab only, development build only.
  {
    path: 'lab/stage',
    loadComponent: () => import('./pages/lab/stage/lab-stage-page').then((m) => m.LabStagePage),
    title: 'What happened, and what might explain it',
    canActivate: [notInBooth],
  },
  // CS3 Stage 1a (2026-12-03): CS3's Steps 2–5 beside one scene kept in place. Lab only, development build only (the page checks).
  {
    path: 'lab/cs3',
    loadComponent: () => import('./pages/lab/cs3/lab-cs3-page').then((m) => m.LabCs3Page),
    title: 'CS3 in one scene',
    canActivate: [notInBooth],
  },
  // CS3 experience prototypes (2026-12-12): one situation, two interaction concepts. Lab only, development build only (the page checks).
  {
    path: 'lab/cs3-worlds',
    loadComponent: () => import('./pages/lab/cs3/lab-worlds-page').then((m) => m.LabWorldsPage),
    title: 'CS3: two ways to experience it',
    canActivate: [notInBooth],
  },
  // CS3 voice (2026-12-14): the conversation with Gemini through a local relay. Lab only, development build only (the page checks).
  {
    path: 'lab/cs3-voice',
    loadComponent: () => import('./pages/lab/cs3-voice/lab-voice-page').then((m) => m.LabVoicePage),
    title: 'CS3 with a voice',
    canActivate: [notInBooth],
    data: { footer: 'On this page, what you write is sent to Google’s Gemini so it can reply. This app doesn’t keep it. Google keeps it for a limited time to check for misuse, and doesn’t use it to train its models.' },
  },
  // A Conversation Guide (2026-12-16): open conversation, rehearsal and notes, through a local relay or with made-up replies. Lab only, development build only (the page checks).
  {
    path: 'lab/guide',
    loadComponent: () => import('./pages/lab/guide/lab-guide-page').then((m) => m.LabGuidePage),
    title: 'A Conversation Guide',
    canActivate: [notInBooth],
    canDeactivate: [(page: LabGuidePage) => page.mayLeave()],
    data: { footer: 'On this page, when the AI is connected, what you write is sent to Google’s Gemini so it can reply. Google keeps it for 55 days to check for misuse, and doesn’t use it to train its models. This app doesn’t keep the conversation; notes you save stay in this browser.' },
  },
  // The same minute, twice (2026-12-26): one minute at a dinner table, heard twice. Lab only, development build only (the page checks).
  {
    path: 'lab/same-minute',
    loadComponent: () => import('./pages/lab/same-minute/lab-same-minute-page').then((m) => m.LabSameMinutePage),
    title: 'The same minute, twice',
    canActivate: [notInBooth],
  },
  // How heavy is it? (2026-12-27): a morning whose things weigh what the person gives them, met twice. Lab only, development build only (the page checks).
  {
    path: 'lab/how-heavy',
    loadComponent: () => import('./pages/lab/how-heavy/lab-how-heavy-page').then((m) => m.LabHowHeavyPage),
    title: 'How heavy is it?',
    canActivate: [notInBooth],
  },
  // CS3 v6 (2026-12-15): two earlier versions, v5 and v6 (English and Turkish). The app has v7. Lab only, development build only (the page checks).
  {
    path: 'lab/cs3-v6',
    loadComponent: () => import('./pages/lab/cs3-v6/lab-cs3-v6-page').then((m) => m.LabCs3V6Page),
    title: 'CS3: earlier versions',
    canActivate: [notInBooth],
  },
  // Engine Stage 2 (2026-12-10): other situations in CS3's scene. Lab only, development build only (the page checks).
  {
    path: 'lab/reuse',
    loadComponent: () => import('./pages/lab/reuse/lab-reuse-page').then((m) => m.LabReusePage),
    title: 'Other situations in CS3’s scene',
    canActivate: [notInBooth],
  },
  // Hybrid assets (2026-12-11): a proof of concept. Lab only, development build only (the pages check).
  {
    path: 'lab/states',
    loadComponent: () => import('./pages/lab/states/lab-states-page').then((m) => m.LabStatesPage),
    title: 'Things as they are',
    canActivate: [notInBooth],
  },
  {
    path: 'lab/states-test',
    loadComponent: () => import('./pages/lab/states/lab-states-test-page').then((m) => m.LabStatesTestPage),
    title: 'The words-hidden test',
    canActivate: [notInBooth],
  },
  // The representation study (docs/visual-study): study code, development build only (the page checks).
  {
    path: 'lab/study/match',
    loadComponent: () => import('./pages/lab/study/match-page').then((m) => m.StudyMatchPage),
    title: 'Representation study: pass E',
    canActivate: [notInBooth],
  },
  {
    path: 'lab/study',
    loadComponent: () => import('./pages/lab/study/study-page').then((m) => m.StudyPage),
    title: 'Representation study',
    canActivate: [notInBooth],
  },
  {
    path: 'lab',
    loadComponent: () => import('./pages/lab/lab-page').then((m) => m.LabPage),
    title: 'Visual Lab',
    canActivate: [notInBooth],
  },
  // Old addresses from before the platform structure.
  { path: 'dev', redirectTo: 'areas/action-growth' },
  { path: 'history', redirectTo: 'records' },
  { path: '**', redirectTo: '' },
];
