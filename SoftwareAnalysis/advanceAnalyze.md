## ==============================  
📌 ENDING ADVANCES  
## ==============================  

### Eventos & Acciones Depuradas
- ✅ Correccion de la vista principal [LoginMultiusuario]
- ✅ Debbugin,Depuracion y  Ajuste correctos y adecuados en la Est. de Ctrl de Navegacion(B. de Navegacion)
- ✅ Despliegue de la vista: Registro de Alumnos === 100%
- ✅ Despliegue de la vista Subida de Materiales (viewUploadMaterials.vue) === 88%
- 🔩 Routing: scripts routes modulados correctos.

--- 
	DESCRIPTION OF DEBBUGING ONE
	 Solucion a viewWelcomeTeachers
	  Se presentaba un error por imagen vectorial, la cual fue corregida modificando la secuencia de 
	  caracteres exacta.
---
	DESCRIPTION OF DEBBUGING TWO
	 Solucion a viewBienvenaStudent
	  Los sintomas fueron muy parecidos a la descripcion 1. Sin embargo la imagen vectorial fue un poco 
	  distinta por lo que la cadena de la secuencia de caracteres obtuvo solo un error de espacio y un
	  caracter modificado en su secuencia absoluta.

---
	TOOLING 

### Description number One
	Error de incosistencia # 1: La vista: LoginMultisuario.vue contiene la navegación recurrente por lo
	que primero ingresa a la vista principal por parte, del router. Y posterior,  a su misma vista por parte
	de la configuracion principal, parece que todo esta en la f(n) redirectByRole en la cual deberá 
	reajustarse de tal suerte que no exista la desicion(condicion) por defecto. 

### Description number Two
	Existe un comportamiento extranio en la forma de interacción del usuario, la cuál describe
	que si el usuario, una vez iniciada sesión con rol profesor y se posiciona en la opc.
	de Registro de estudiantes. Este la muestra correcta, pero si lo hace en cualquiera de sus
	3 opciones principales. Y posterior se posiciona en la 4ta, entonces no se muestra nada.

---
	 ERRORS MAINs
### Errors main Description
	 existen errores triviales los cuales son en su estado(store) de c/vista
	 nunca fueron definidos o  inclusive errores de bundle(en tiempo de ejecucion)
	 los cuáles representan que el componente no fue posible identificarse.
	 - Todos estos errores no representan ninguna amenza, pero deberán corregirse 
	 en la brevedad posible. Para obtener un flujo secuencial cohesionado, 
---
 	 DESIGN OF STAICTICS
 	 Total Vistas Diseñadas   ------ 3
 	 Total Vistas Funcionales ------ 1
 	 Vistas faltantes Funcionales y Diseñadas ----- 8

