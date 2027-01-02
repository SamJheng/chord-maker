import type { RouteObject } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import {
  AiChatPage,
  ChordProPage,
  NotFoundPage,
  SettingsPage,
  SongEditorPage,
  SongPlayPage,
  SongsPage,
} from '../pages';

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <SongsPage /> },
      { path: 'songs', element: <SongsPage /> },
      { path: 'songs/new', element: <SongEditorPage /> },
      { path: 'songs/ai', element: <AiChatPage /> },
      { path: 'songs/:id', element: <SongPlayPage /> },
      { path: 'songs/:id/edit', element: <SongEditorPage /> },
      { path: 'chordpro', element: <ChordProPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
