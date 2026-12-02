# Explicacion de porcentajes para el usuario

Este documento explica, en lenguaje simple, que significan los porcentajes que ves en la aplicacion.

## Porcentaje de victoria

Este numero te dice cuantas veces, de cada 100 situaciones parecidas, terminarias con la mejor mano.

Ejemplo:

- si pone `62%`, significa que en una situacion como esa ganarias aproximadamente 62 veces de cada 100.

En palabras sencillas:

- cuanto mas alto sea, mas fuerte es tu posicion frente a los rivales desconocidos.

## Porcentaje de empate

Este numero indica cuantas veces no ganarias tu solo, pero tampoco perderias, porque compartirias la mejor mano con otro jugador.

Ejemplo:

- si pone `8%`, significa que en 8 de cada 100 casos acabarias empatando.

En palabras sencillas:

- no es una victoria completa, pero tampoco es una derrota.
- normalmente implica repartir el bote con otro jugador.

## Porcentaje de derrota

Este numero muestra cuantas veces un rival acabaria teniendo una mano mejor que la tuya.

Ejemplo:

- si pone `30%`, significa que perderias en unas 30 de cada 100 situaciones parecidas.

En palabras sencillas:

- cuanto mas alto sea este numero, peor es tu situacion actual.

## Equity efectiva

La aplicacion usa una idea llamada `equity efectiva` para aconsejar si entrar o no.

Se calcula asi:

- victoria cuenta como `1`
- empate cuenta como `0.5`
- derrota cuenta como `0`

Ejemplo:

- si tienes `50%` de victoria y `10%` de empate,
- tu equity efectiva es `55%`

porque:

- `50% + (10% / 2) = 55%`

En palabras sencillas:

- es una forma de resumir cuanto valor real tiene tu mano cuando ganar y empatar no valen lo mismo.

## Pot odds minimas

Este porcentaje te dice la equity minima que necesitas para que el call tenga sentido matematico segun el dinero que tienes que poner y el tamano del bote.

Ejemplo:

- si hay un bote de `40`
- y tienes que pagar `10`
- entonces necesitas menos equity que si el bote fuera de `10` y tuvieras que pagar tambien `10`

En palabras sencillas:

- cuanto mas pequeno sea el call comparado con el bote, mas facil es justificar entrar.

## Ventaja estimada

Es la diferencia entre:

- tu equity efectiva
- y las pot odds minimas

Si este valor es positivo:

- tu entrada parece rentable desde un punto de vista matematico.

Si este valor es negativo:

- el call parece malo matematicamente.

## Riesgo sobre stack

Este numero indica que parte de tu dinero actual arriesgas si haces call.

Ejemplo:

- si tienes `100`
- y el call es `20`
- el riesgo sobre stack es `20%`

En palabras sencillas:

- aunque una jugada pueda parecer correcta por equity, puede ser demasiado peligrosa si compromete gran parte de tu stack.

## Como leerlo todo junto

Una forma simple de interpretarlo es esta:

- `victoria alta` y `derrota baja`: buena señal
- `empate alto`: parte de tu resultado acabara repartido
- `equity efectiva mayor que pot odds`: el call tiene sentido matematico
- `riesgo sobre stack muy alto`: entra con mas cuidado, aunque la equity sea aceptable

## Importante

La aplicacion no sabe:

- las cartas reales de los rivales
- su forma de jugar
- si van de farol
- si van a resubir

Por eso estos porcentajes son una ayuda matematica, no una garantia.
