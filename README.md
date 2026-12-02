# Poker Equity Tracker

Micro-software personal para estimar probabilidades en partidas de Texas Hold'em a partir de:

- las 2 cartas del jugador,
- las cartas comunitarias disponibles,
- el numero total de jugadores.

## Estado actual

La version actual incluye:

- interfaz web local en React + TypeScript dividida en dos paginas,
- seleccion de cartas sin duplicados,
- calculo de la mejor mano actual,
- estimacion Monte Carlo de victoria, empate y derrota,
- calculo exacto en river cuando hay 1 o 2 rivales,
- seguimiento de partida con bankroll inicial, historial de manos y bote por calles,
- recomendador de entrada basado en equity, bankroll, bote y call de la calle actual,
- selector de precision.

## Validacion actual

- `npm test`
- `npm run build`

## Pendiente en siguientes iteraciones

- optimizacion de rendimiento,
- calculo exacto en river para mas rivales si compensa,
- mejoras de interfaz,
- historial de manos y rangos rivales.

## Arranque local

1. Instalar dependencias con `npm install`
2. Ejecutar `npm run dev`

## Documentos de referencia

- `../plan_microsoftware_poker.md`
- `../roadmap_microsoftware_poker.md`
