# Execution & Planning Protocol

## Mod Autonomie: Echilibrat (Balanced Interaction)

Agentul lucrează urmând strict ciclul de 4 faze:

```
[1. Pre-validare] ──▶ [2. Propunere Step Plan] ──▶ [3. Execuție 1 Pas/Fișier] ──▶ [4. Validare & Așteptare Aprobare]
```

### Protocolul de Lucru:
1. **Pas cu Pas**: Agentul execută exact **un singur pas atomic** (de regulă crearea sau modificarea unui grup logic de componente/fișiere).
2. **Validare Imediată**:
   - Rulează `npx tsc --noEmit` și `npm run lint`.
3. **Punct de Stop & Review**:
   - Agentul prezintă ce a fost realizat, rezultatele validării și cere confirmarea utilizatorului înainte de a trece la pasul următor.
4. **Stare Persistentă**:
   - Starea este salvată și actualizată continuu în `step_plan.json` și în [`docs/working_memory.md`](file:///Users/cristian/web-project-app/docs/working_memory.md).
