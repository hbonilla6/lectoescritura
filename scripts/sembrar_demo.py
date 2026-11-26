#!/usr/bin/env python3
"""Siembra datos de DEMOSTRACIÓN en un servidor de desarrollo: docentes, un estudiante y contenido aprobado.
Uso: [ADMIN_PASSWORD=...] python3 scripts/sembrar_demo.py [http://localhost:5223]
Solo para desarrollo: crea usuarios con claves conocidas."""
import json, os, sys, urllib.request, urllib.error

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5223").rstrip("/")
ADMIN = ("admin", os.environ.get("ADMIN_PASSWORD", "Admin-Dev-2026"))
CLAVE = "Demo-12345"


def llamar(metodo, ruta, cuerpo=None, token=None, ok=(200, 201, 204)):
    req = urllib.request.Request(BASE + ruta, method=metodo,
                                 data=json.dumps(cuerpo).encode() if cuerpo is not None else None)
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(req) as r:
            datos = r.read()
            return r.status, (json.loads(datos) if datos else None)
    except urllib.error.HTTPError as e:
        cuerpo_err = e.read().decode()[:300]
        if e.code in ok:
            return e.code, None
        raise SystemExit(f"{metodo} {ruta} -> {e.code}: {cuerpo_err}")


def entrar(usuario, clave):
    return llamar("POST", "/api/auth/login", {"usuario": usuario, "password": clave})[1]["token"]


def crear_usuario(admin, usuario, nombre, rol, grado=None):
    s, _ = llamar("POST", "/api/usuarios", {"usuario": usuario, "password": CLAVE, "nombreCompleto": nombre,
                                            "rol": rol, "grado": grado, "seccion": "A" if grado else None},
                  admin, ok=(201, 400))
    print(f"  {rol:<10} {usuario:<10}", "creado" if s == 201 else "ya existía")


admin = entrar(*ADMIN)
print("Usuarios (clave", CLAVE + "):")
crear_usuario(admin, "docente1", "Docente Uno", "Docente")
crear_usuario(admin, "docente2", "Docente Dos", "Docente")
crear_usuario(admin, "ana", "Ana López", "Estudiante", "2°")
crear_usuario(admin, "luis", "Luis Pérez", "Estudiante", "5°")

d1, d2 = entrar("docente1", CLAVE), entrar("docente2", CLAVE)


def publicar(ruta, cuerpo):
    """Crea con docente1 y aprueba con docente2 (el flujo real de revisión)."""
    _, c = llamar("POST", f"/api/{ruta}", cuerpo, d1)
    llamar("PUT", f"/api/{ruta}/{c['id']}/estado", {"estado": "EnRevision"}, d1)
    llamar("PUT", f"/api/{ruta}/{c['id']}/estado", {"estado": "Aprobado"}, d2)
    return c["id"]


def pregunta(tipo, cid, enunciado, correcta, otras):
    ops = [{"texto": correcta, "esCorrecta": True}] + [{"texto": o, "esCorrecta": False} for o in otras]
    llamar("POST", "/api/preguntas", {"tipo": tipo, "contenidoId": cid, "enunciado": enunciado, "opciones": ops}, d1)


print("Palabras de los juegos:")
PALABRAS = [("Primero", "casa", "ca-sa", 1), ("Primero", "mesa", "me-sa", 1), ("Primero", "sapo", "sa-po", 1), ("Primero", "luna", "lu-na", 1),
            ("Primero", "gato", "ga-to", 1), ("Primero", "pelota", "pe-lo-ta", 2), ("Primero", "ventana", "ven-ta-na", 2),
            ("Primero", "mariposa", "ma-ri-po-sa", 3), ("Segundo", "escuela", "es-cue-la", 1), ("Segundo", "cuaderno", "cua-der-no", 2),
            ("Segundo", "biblioteca", "bi-blio-te-ca", 3), ("Segundo", "naturaleza", "na-tu-ra-le-za", 3)]
nuevas = sum(llamar("POST", "/api/palabras", {"texto": t, "silabas": sil, "ciclo": c, "dificultad": d, "imagenUrl": None}, d1, ok=(201, 409))[0] == 201
             for c, t, sil, d in PALABRAS)
print(f"  {nuevas} nuevas ({len(PALABRAS) - nuevas} ya existían)")

print("Contenido:")
c1 = publicar("cuentos", {"titulo": "El patito perdido", "ciclo": "Primero", "tema": "Animales", "valor": "Solidaridad",
    "generadoConIA": False, "portadaUrl": None, "paginas": [
        {"orden": 1, "texto": "Un patito se perdió en el parque.", "ilustracionUrl": None},
        {"orden": 2, "texto": "Una niña lo encontró y lo llevó con su mamá.", "ilustracionUrl": None},
        {"orden": 3, "texto": "Todos ayudaron al patito a volver a casa.", "ilustracionUrl": None}]})
pregunta("Cuento", c1, "¿Dónde se perdió el patito?", "En el parque", ["En la escuela", "En el mar"])
c2 = publicar("cuentos", {"titulo": "La biblioteca del pueblo", "ciclo": "Segundo", "tema": "Lectura", "valor": "Responsabilidad",
    "generadoConIA": False, "portadaUrl": None, "paginas": [
        {"orden": 1, "texto": "Marta visitaba la biblioteca cada tarde para leer.", "ilustracionUrl": None},
        {"orden": 2, "texto": "Un día decidió cuidar los libros y prestarlos a sus vecinos.", "ilustracionUrl": None}]})
pregunta("Cuento", c2, "¿Qué decidió hacer Marta?", "Cuidar y prestar los libros", ["Vender los libros", "Cerrar la biblioteca"])
p1 = publicar("poemas", {"titulo": "La luna", "autor": "Docente Uno", "ciclo": "Primero", "tema": "Naturaleza", "valor": "Gratitud",
    "generadoConIA": False, "texto": "La luna sale de noche\ncon su luz de plata,\nyo la miro por mi ventana\ny ella me sonríe, callada."})
pregunta("Poema", p1, "¿Cuándo sale la luna?", "De noche", ["De mañana", "Al mediodía"])
for t, s, e, ci in [
    ("Más vale tarde que nunca", "Es mejor hacer algo tarde que no hacerlo.", "Llegué tarde, pero más vale tarde que nunca.", "Primero"),
    ("A caballo regalado no se le mira el diente", "Cuando te regalan algo, no te quejes de cómo es.", "Me dieron un cuaderno usado y lo agradecí.", "Segundo"),
    ("En boca cerrada no entran moscas", "A veces es mejor callar que decir algo que no conviene.", "No dije nada para no pelear.", "Segundo"),
    ("Camarón que se duerme se lo lleva la corriente", "Quien se descuida pierde las oportunidades.", "Estudié a tiempo y no perdí la nota.", "Primero"),
    ("Al que madruga, Dios lo ayuda", "Levantarse temprano ayuda a hacer más cosas.", "Me levanté temprano y terminé la tarea.", "Primero"),
]:
    publicar("refranes", {"texto": t, "significado": s, "ejemplo": e, "ciclo": ci, "tema": "Sabiduría popular", "valor": "Perseverancia", "generadoConIA": False})
print("  2 cuentos, 1 poema y 5 refranes aprobados, con preguntas.")
print("\nListo. Entra como: ana / luis (estudiantes), docente1 / docente2 (docentes). Clave:", CLAVE)
