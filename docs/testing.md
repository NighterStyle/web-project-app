# Testing & Validation Strategy

## Protocol de Validare (Varianta A: Rapidă & Strictă)
Conform deciziei de arhitectură, **nu** folosim Playwright sau framework-uri greoaie de E2E în această etapă. Validarea fiecărui pas de execuție se face strict prin:

1. **Verificare Statică de Tipuri (Zero Erori TypeScript)**:
   ```bash
   npx tsc --noEmit
   ```
   Niciun fișier nu este acceptat dacă conține erori de compilare sau tipuri `any` nejustificate.

2. **Linter & Code Style**:
   ```bash
   npm run lint
   ```
   Codul trebuie să fie curat, fără warning-uri sau erori de sintaxă.

3. **Verificare Vizuală & Runtime**:
   - Dev serverul Turbopack (`next dev`) trebuie să compileze paginile fără erori de runtime.
   - Confirmare vizuală a temei Modern Emerald / Midnight (`slate-950`, accente `emerald-400`, carduri `slate-900/80`).

4. **Regula Anti-Regresie**:
   - Nu se trece la pasul următor dacă pasul curent are erori de linter sau TypeScript nerezolvate.
