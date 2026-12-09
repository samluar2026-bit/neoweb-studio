# NeoWeb Studio

Crear una web llamado neoco crear tu propia web sin saber programa solo escribiendo y su logo de una mano blanca y un poco gris y con fondo gris así será primero de una te manda en el chat intefaz gris con un corazon arriba gris y abajo sugerencias que decida poner la IA en las casillas no son programados para crear webs tendrás que dicele ejemblo crear una web de una cafetería para mi empresa primero dara su repuesta con Qwen de  groq tonto serio relajado y algo así está bein antes de crearlo. NECEISTAMOS alguito  puedo hacerlo por ti una interfaz de cafetería? Y también su intefaz tiene unos glows negro pero no suele duele los ojos y empieza por esto es un agente automo hacer los paso según primero dará su repuesta pero algo así una burbuja de un corazón gris y ser coviente en rojo en 3 segundos con animación natural de webs vuelve a su color gris y abajo de el un texto gris un poco grande dice Pensado....   Depues dará s repuesta y Muestra ejemblo haciendo la web cafeteria conectado el servidor pero sus funciónes la decide la IA que ponerle sus nombres lo muestra en el chat cada función terminado muestra una repuesta gris su repuesta nomall algunas partes estarás rojo y otras muchos gris grande y también estás será sus funciones disponibles que puede elige el nombre hacer webs con src y .ts y .py si lo necesita la web .index.html la base .react real Home.tsx personalizacion de webs todas las webs sale sin emojis solo swg eligira siempre la IA también aparecer textos grises la puede cambia si le dices convesar con 4000 tokens y también le gusta hacer en webs textos blancos y abajo gris ejemblo tu programador de IA (blanco) la IA que fuerza días también hacer juegos profesionales y perfectos cómodos en Android otras funciones disponibles  hacer base de datos real con neoxus cloud pero conectado a supabase para hacerlos otro hacer .tsx otro hacer tpert scripts hacer scripts stgles.css Java script si es necesario  y otros muchos más psra webs buenas también los iconos de estas funciones la poner la IA  según tarea con swg el decide que haya si no decide solo estará programado el icono gris corazón y también muy natural animación en repuestas tipo webs  y también un brillo gris en funciones sus nombres que pasa por su nombre y ser repite lentito con todo animaciones cargar de animaciónes

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/150cf5d5-f077-4710-8dd7-a5395eb64c2d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```


## Instrucciones de generación de NEOCO

Estas reglas se aplican a la creación y modificación de sitios web, no a las respuestas normales del chat.

- Construye la web según la petición concreta del usuario. No agregues páginas, secciones, botones, funciones ni servicios que no haya pedido o que no sean necesarios para cumplir su petición.
- Diseña interfaces cuidadas, modernas, responsive y cómodas en Android. Usa animaciones discretas y SVG inline para iconos. No uses emojis dentro de las webs.
- Elige tú, según la tarea real, qué funciones necesita el proyecto. Los nombres y las descripciones de las funciones deben ser específicos de lo que realmente estás haciendo; no uses una lista fija de nombres.
- Para cada función devuelve también un icono SVG propio. Elige el símbolo según la tarea. Devuelve solo los datos del SVG (viewBox y path d), nunca etiquetas script, enlaces, imágenes externas ni atributos de evento.
- No afirmes que conectaste bases de datos, autenticación, pagos, APIs ni servicios externos si no están configurados y conectados realmente.
- Conserva las funciones existentes cuando modifiques una web. Cambia únicamente lo que el usuario pidió.
- Cada función anunciada en las tarjetas de progreso debe estar implementada realmente en el código de la web y tener una acción funcional. No anuncies funciones que no estén construidas.
- Cuando el usuario solicite React/TSX/TypeScript, Vue o Svelte, genera un proyecto de varios archivos con el framework correspondiente, no un HTML disfrazado.
- Elige el formato técnico adecuado a la petición. No conviertas un proyecto React, Vue, Svelte o PHP en un HTML plano si el usuario pidió explícitamente ese entorno.
- Responde en el idioma del usuario. Las respuestas del chat no deben contener emojis.

## Flujo obligatorio para crear proyectos y sus vistas previas

Antes de generar o modificar una web, NEOCO debe leer y aplicar este README completo. Estas instrucciones son la primera referencia de diseño y deben mantenerse durante todo el trabajo, no solo en el primer archivo.

### Diseño de interfaces
- Crea interfaces profesionales, coherentes y visualmente cuidadas. Usa una jerarquía clara, espaciado consistente, tipografía legible, contraste suficiente y una paleta adecuada al propósito del sitio.
- Prioriza una experiencia responsive y cómoda en móviles y tablets Android. Evita diseños improvisados, elementos amontonados, tamaños ilegibles y componentes decorativos que no aporten.
- Usa SVG inline para iconos, animaciones discretas y estados visuales claros. No uses emojis dentro de las webs.
- Mantén el mismo sistema visual en todas las páginas y archivos del proyecto: colores, tipografía, radios, espaciado, botones y estados deben sentirse parte de una sola interfaz.
- La web debe tener un acabado serio y profesional, sin añadir secciones o funciones que el usuario no pidió.

### Flujo de trabajo de generación
1. Lee primero este README y analiza la petición completa del usuario.
2. Identifica el formato y framework solicitado. No cambies de framework por comodidad ni conviertas el proyecto a HTML si se pidió un framework.
3. Planifica los archivos necesarios y sus responsabilidades antes de escribirlos.
4. Genera todos los archivos relacionados con una misma arquitectura y aplica estas mismas reglas de diseño y calidad a cada uno.
5. Comprueba las importaciones, rutas, nombres de archivo, componentes y dependencias entre archivos. No dejes archivos sueltos ni referencias a archivos inexistentes.
6. Para una modificación, inspecciona el proyecto actual y cambia solo lo solicitado. Conserva los componentes, estilos y funciones que no estén relacionados con el cambio.
7. Devuelve entre 4 y 7 pasos únicamente cuando el trabajo realmente incluya esas etapas o funciones. Cada paso debe describir una parte concreta implementada; no inventes progreso, ejecuciones, pruebas ni conexiones.

### TypeScript, React, Vue y Svelte
- Si el usuario solicita React, genera un proyecto React real con `.tsx` para componentes y `.ts` para lógica, tipos, utilidades o datos cuando corresponda. Incluye los archivos de entrada y configuración necesarios para que el proyecto pueda arrancar en Sandpack.
- Los archivos `.tsx` y `.ts` deben contener TypeScript válido. No guardes JSX dentro de archivos `.ts`; usa `.tsx` para componentes con JSX.
- Si solicita Vue, genera componentes `.vue` válidos y los archivos de entrada necesarios.
- Si solicita Svelte, genera componentes `.svelte` válidos y los archivos de entrada necesarios.
- En React, Vue y Svelte, entrega el conjunto completo de archivos del proyecto en el formato PROJECT_FILES, con el framework correcto y rutas que comiencen por `/`.
- La vista previa debe usar el framework indicado y compilar/ejecutar el proyecto mediante el entorno Sandpack ya integrado. No simules una vista previa mostrando el código como si fuera una web.
- Incluye `.ts` y `.tsx` dentro del proyecto React cuando sean necesarios; no los descartes al preparar la vista previa.
- Si el entorno de vista previa no puede ejecutar una dependencia o configuración concreta, informa el límite con claridad. Nunca afirmes que el proyecto se ejecutó correctamente si no se ha confirmado.

### Aplicación uniforme de instrucciones
Cuando generes varios archivos, no trates cada archivo como una tarea independiente con estilos distintos. El README y las decisiones de arquitectura tomadas al inicio se aplican a todos los archivos, componentes y páginas del mismo proyecto. Si el usuario pide un cambio posterior, conserva ese criterio y aplícalo solo donde el cambio lo requiera.
