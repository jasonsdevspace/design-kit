/*
 * The presses focus on arrival answers, started with nothing else. A page whose arrival views load
 * in a later chunk imports this entry in its first chunk, so the press that loads its first lazy
 * view is heard. It exports nothing, so a bundler keeps it only for the listeners it adds, which
 * the package names in `sideEffects`.
 */
import './presses.js';
