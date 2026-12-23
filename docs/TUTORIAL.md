# Cómo usar Shellf

Shellf es tu biblioteca personal de cosas técnicas: código, comandos, notas, configuraciones y enlaces. La idea es guardar algo una vez y encontrarlo en segundos.

Ábrela en **https://shellf.pierooof.dev**, desde el ordenador o el móvil.

## 1. Crea tu cuenta

1. Pulsa **Crear cuenta** en la pantalla de acceso.
2. Escribe tu nombre, tu email y una contraseña de al menos 10 caracteres.

El email identifica tu cuenta y no se puede cambiar después. La sesión dura 7 días en cada dispositivo.

## 2. Conoce la pantalla de inicio

![Pantalla de inicio de Shellf](tutorial/inicio.png)

- **Menú de arriba:** todas las secciones. En el móvil se abre con el botón de menú.
- **La balda:** lo último que has guardado o cambiado. Cada libro es un recurso y su color indica el tipo. Pasa por encima para ver de qué va y púlsalo para abrirlo.
- **Añadir a la balda:** crea un recurso eligiendo ya su tipo.
- **Buscador:** busca en todo lo que has guardado.
- **Nuevo:** guarda algo desde cualquier página.
- **Colecciones:** cada una es una balda, y cada lomo de color es un recurso.

## 3. Guarda tu primer recurso

Pulsa **Nuevo** y elige el tipo:

| Tipo | Úsalo para |
|---|---|
| Código | Funciones y fragmentos que reutilizas |
| Comando | Órdenes de terminal que siempre olvidas |
| Nota | Explicaciones y apuntes, escritos en Markdown |
| Configuración | Archivos como los de Nginx, Docker o tu editor |
| Bookmark | Enlaces a documentación, artículos o herramientas |

Escribe un título y el contenido, o la URL si es un bookmark. La descripción y las etiquetas son opcionales. Termina con **Guardar recurso**.

Dos consejos:

- **Etiquetas:** sepáralas por comas, por ejemplo `react, hooks`. Puedes poner hasta 10.
- **Enlaces repetidos:** si ya habías guardado una URL, Shellf te avisa y te lleva a la que tienes.

> **No guardes contraseñas ni claves.** Shellf no cifra el contenido. Para eso usa un gestor de contraseñas.

## 4. Usa lo que has guardado

![Página de un snippet](tutorial/snippet.png)

Abre un recurso para ver todas sus acciones:

- **Copiar** lleva el contenido al portapapeles.
- La **estrella** lo añade a **Favoritos**.
- **Colecciones** lo coloca en una o varias baldas.
- Desde ahí también puedes **editarlo** o **eliminarlo**. Eliminar no se puede deshacer.

## 5. Encuentra cualquier cosa

![Resultados de una búsqueda](tutorial/busqueda.png)

1. Pulsa <kbd>Ctrl</kbd>+<kbd>K</kbd> (<kbd>Cmd</kbd>+<kbd>K</kbd> en Mac).
2. Escribe una o varias palabras y pulsa <kbd>Intro</kbd>.

Busca en títulos, descripciones, enlaces, etiquetas y también dentro del código. Si escribes varias palabras, aparecen los recursos que las contienen todas. Después puedes filtrar y ordenar los resultados.

La búsqueda distingue los acentos: `configuracion` no encuentra «configuración».

## 6. Organiza tus enlaces por categorías

En **Bookmarks**, pulsa **Categorías** para crearlas, cambiarles el nombre o borrarlas. Luego elige la categoría al guardar o editar un enlace. Si borras una categoría, sus enlaces no se pierden: quedan sin categoría.

## 7. Agrupa recursos en colecciones

![Página de una colección](tutorial/coleccion.png)

Una colección reúne recursos de cualquier tipo, por ejemplo todo lo que necesitas para empezar un proyecto.

1. Entra en **Colecciones** y crea una.
2. Pulsa **Añadir recursos** y búscalos.
3. Ordénalos con las flechas. La **X** quita un recurso de la colección, pero no lo borra de tu biblioteca.

### Compartirla

Las colecciones son privadas hasta que tú lo decidas.

1. Pulsa **Publicar** y confirma.
2. Usa **Copiar enlace** y envíalo. Quien lo tenga podrá verla sin cuenta, pero no cambiarla.

Se ven todos sus elementos completos, también los que añadas más tarde. Para dejar de compartirla, pulsa **Hacer privada**: el enlace deja de funcionar y, si vuelves a publicarla, tendrá uno nuevo.

## 8. Tu cuenta

- **Tema claro u oscuro:** con el botón de la luna o el sol.
- **Nombre y contraseña:** pulsa tu nombre en el menú para abrir el perfil. Al cambiar la contraseña se cierran las sesiones de tus otros dispositivos.
- **Contraseña olvidada:** pulsa **He olvidado mi contraseña** en la pantalla de acceso. Te llega un enlace que caduca a los 30 minutos.

### Borrar la cuenta

![Confirmación para borrar la cuenta](tutorial/borrar-cuenta.png)

En tu perfil, pulsa **Borrar cuenta** y confírmalo con tu contraseña. Se borran al momento tus recursos, etiquetas, categorías y colecciones, y dejan de funcionar los enlaces que hayas compartido. **No se puede deshacer.**
