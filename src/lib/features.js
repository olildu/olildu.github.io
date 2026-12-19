import { lazy } from 'react';
import NotFound from '../pages/NotFound.jsx';

// Feature modules load lazily through a glob so the shell keeps working
// while any one of them is missing or being rebuilt.
const modules = import.meta.glob(['../features/*/*.jsx', '../pages/CaseStudy.jsx', '../pages/Archive.jsx']);
const Nothing = () => null;
const load = (path, fallback = Nothing) =>
  lazy(() => (modules[path] ? modules[path]() : Promise.resolve({ default: fallback })));

export const CaseStudy = load('../pages/CaseStudy.jsx', NotFound);
export const Archive = load('../pages/Archive.jsx', NotFound);
export const AboutBook = load('../features/book/AboutBook.jsx');
export const Letter = load('../features/letter/Letter.jsx');
export const GamePanel = load('../features/game/GamePanel.jsx');

/** Warm a feature chunk on hover/idle so it opens instantly. */
export const prefetch = (name) => {
  const path = { book: '../features/book/AboutBook.jsx', letter: '../features/letter/Letter.jsx', game: '../features/game/GamePanel.jsx', case: '../pages/CaseStudy.jsx' }[name];
  modules[path]?.().catch(() => {});
};
