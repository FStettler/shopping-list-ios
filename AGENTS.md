# Shopping list para iPhone

# Diseño
La app debe ser sencilla pero con un diseño "cool". Con tema oscuro.

# Pantalla principal
Acceso a productos guardados
Acceso a nueva lista

# Nueva lista
Es la típica lista de compras.

## Reglas
Debe permitir cargar los productos a mano con un ícono +.
Debe tener autocorrector de palabras.
Debe presetear la primera letra a mayúsculas.
Debe tener un scroll amigable.
Debe poder configuar cantidad. Por defecto es 1.
Debe permitir eliminar el producto de la lista haciendo swipe left.
Debe permitir guardar el producto haciendo swipe right.
Debe tener un checkbox a la izquierda. Función: marcarlo como comprado.
Se mantiene en memoria hasta que una nueva lista es creada.

## Listado secundario
Al hacer click en el checkbox, el producto debe moverse a un listado secundario donde se acumulan los productos marcados
El listado secundario es idéntico al principal pero:
- Las letras están grises (como de fondo)
- El checkbox está tildado siempre
- Está separado del listado principal por una línea horizontal
- Debe permitir deschequear el checkbox para que tenga el comportamiento contrario: que vuelva al listado principal como estaba antes

# Productos guardados
Es una lista de productos guardados que generalmente se utilizan en las listas

## Reglas
Debe permitir cargar los productos a mano con un ícono +.
Debe tener autocorrector de palabras.
Debe presetear la primera letra a mayúsculas.
Debe tener un scroll amigable.
Debe poder configuar cantidad. Por defecto es 1.
Debe permitir eliminar el producto de la lista haciendo swipe left.
Debe tener un checkbox a la izquierda. Función: agregarlo a una lista nueva.
Debe tener un botón `crear lista` que permita crear una `nueva lista` a raíz de los productos con checkbox marcados.