# Hacker News clone: client web

Client web **responsive** del clon de [Hacker News](https://news.ycombinator.com/) fet amb React per a
l'assignatura ASW (UPC). Consumeix l'API REST de nivell 2 desenvolupada al segon lliurament
(backend en Ruby on Rails) i ofereix les mateixes funcionalitats que l'aplicació web del primer
lliurament, excepte l'autenticació: en lloc del login hi ha un **selector d'usuari** a la pàgina
principal, amb les api-keys definides al codi.

## Equip

| Nom i cognoms     | Usuari de GitHub |
|-------------------|------------------|
| Alex Blanco       | https://github.com/alexblancopastor-ctrl    |
| Simona Duelt      | https://github.com/saimonSaysClapYourHands  |
| Raúl Guasch       | https://github.com/raul-guasch              |
| Marc Planas       | https://github.com/Marc-PlanasBosch         |
| Jan Santaliestra  | https://github.com/sSantaliestraJ           |

## Gestió del projecte

Seguiment del projecte (backlog, sprints i tasques) a Taiga:
- https://tree.taiga.io/project/marc-planasbosch-asw2627q1-hn13a

## Enllaços

| Recurs                          | Enllaç |
|---------------------------------|--------|
| Repositori del backend          | https://github.com/asw2627q1-hn13a/practica1 |
| Backend desplegat a Render      | https://practica1-65h7.onrender.com/ |
| API REST (URL base)             | https://practica1-65h7.onrender.com/api/v1 |
| Especificació OpenAPI           | [`api/api.yaml`](https://github.com/asw2627q1-hn13a/practica1/blob/main/api/api.yaml) (repositori del backend) |
| Client web desplegat            | _Pendent (FE-05)_ |

## Tecnologies

- [React](https://react.dev/) + [Vite](https://vite.dev/)
- JavaScript (mòduls ES)

## Requisits

- [Node.js](https://nodejs.org/) 20.19 o superior (o 22.12 o superior)
- npm (inclòs amb Node.js)
- Git
- Una instància del backend en funcionament (la desplegada a Render o una d'local)

## Instal·lar el client

```bash
git clone https://github.com/asw2627q1-hn13a/practica3
cd practica3
npm install
```

## Configuració

Copia el fitxer d'exemple de variables d'entorn:

```bash
cp .env.example .env
```

```powershell
# PowerShell (Windows)
Copy-Item .env.example .env
```

| Variable       | Descripció                  | Valor d'exemple                  |
|----------------|-----------------------------|----------------------------------|
| `VITE_API_URL` | URL base de l'API REST      | `http://localhost:3000/api/v1`   |

El fitxer `.env` no es puja al repositori. Segons el backend que vulguis fer servir:

- **Backend local:** `VITE_API_URL=http://localhost:3000/api/v1`
- **Backend desplegat:** `VITE_API_URL=https://practica1-65h7.onrender.com/api/v1`

Després de canviar `.env` cal reiniciar el servidor de desenvolupament.

## Executar el client en local

```bash
npm run dev
```

Obre http://localhost:5173.

Altres ordres disponibles:

```bash
npm run build     # genera la versió de producció a dist/
npm run preview   # serveix en local la versió de producció
npm run lint      # executa ESLint
```

## Backend

Aquest client no té base de dades pròpia: tota la informació surt de l'API del backend.
Hi ha dues opcions per fer-lo servir.

### Opció A: backend desplegat a Render (la més senzilla)

No cal instal·lar res més. Posa la URL de Render a `VITE_API_URL` (vegeu la secció anterior).

> Render (pla gratuït) atura l'aplicació quan fa estona que no rep peticions, i la primera
> petició pot trigar fins a un minut. Obre https://practica1-65h7.onrender.com/ al navegador
> abans de començar.
>
> La base de dades de Render és la de producció (la de la demo): no s'hi ha de fer proves
> que esborrin o modifiquin dades importants.

### Opció B: backend en local

Segueix les instruccions del [README del backend](https://github.com/asw2627q1-hn13a/practica1#executar-laplicació-en-local)
(requereix Ruby, Rails 8.1 i PostgreSQL o Docker). Resumit:

```bash
git clone https://github.com/asw2627q1-hn13a/practica1
cd practica1
bundle install
bin/rails db:create db:migrate db:seed
bin/rails server
```

> A Windows natiu, posa `ruby` davant de cada ordre: `ruby bin/rails server`.

El backend queda a http://localhost:3000 i l'API a http://localhost:3000/api/v1.

El backend ha de permetre peticions CORS des de l'origen del client (`http://localhost:5173`
en desenvolupament). Si no és així, el navegador bloquejarà les crides.

## Selector d'usuari i api-keys

No hi ha login. A la pàgina principal hi ha un desplegable per triar entre diversos usuaris
(més de dos) i el client envia la capçalera `X-API-KEY` amb l'api-key de l'usuari seleccionat
a totes les peticions.

Les api-keys estan escrites al codi (es definiran a FE-03) i han de correspondre a usuaris que
existeixin a la base de dades del backend que facis servir:

- **Backend local:** són els usuaris creats amb `db:seed`. Pots consultar la seva api-key al
  perfil de l'usuari (a l'aplicació web del backend, un cop loguejat) o a la consola de Rails.
- **Backend desplegat:** són usuaris de la base de dades de Render. Per obtenir la teva api-key
  entra a https://practica1-65h7.onrender.com/, fes **login** amb GitHub, clica el teu nom
  d'usuari i copia el camp **your api-key**.

> Les api-keys donen accés a l'API en nom de l'usuari. Les que hi ha al codi són només de
> proves: no hi posis la teva api-key personal ni les facis servir per a res més.

## Desplegament

_Pendent (FE-05)._ Quan el client estigui desplegat, aquí s'hi afegiran l'URL i les
instruccions.

## Estructura del projecte

```
src/
├── main.jsx      # punt d'entrada
├── App.jsx       # component arrel
└── assets/       # recursos estàtics
```

L'estructura s'ampliarà a mesura que s'implementin les històries (capa de servei de l'API,
components, pàgines, etc.).

## Problemes habituals

- **`Network Error` o error de CORS a la consola del navegador:** el backend no permet
  l'origen del client. Comprova que el backend està en marxa i que té CORS configurat per a
  `http://localhost:5173`.
- **Les peticions fallen o triguen molt amb el backend de Render:** l'aplicació estava
  aturada. Obre-la al navegador, espera que carregui i torna-ho a provar.
- **`401` a totes les peticions:** l'api-key de l'usuari seleccionat no existeix a la base de
  dades del backend que fas servir (per exemple, una api-key de local contra Render).
- **Les peticions van a una URL equivocada:** revisa `VITE_API_URL` a `.env` i reinicia
  `npm run dev`.
- **El port 5173 està ocupat:** Vite en farà servir un altre automàticament; mira el port que
  mostra la terminal. Si el canvia, el backend ha de permetre també aquest origen a CORS.
- **Error en fer `npm install` o `npm run dev`:** comprova la versió de Node amb
  `node --version` (mínim 20.19 o 22.12).

## Flux de treball

- Una branca per història d'usuari (per exemple, `feature/FE-02-api-service`).
- Pull request revisada per almenys un altre membre de l'equip abans de fer merge a `main`.
- Commits petits i freqüents.
- Cada història té a Taiga les tasques corresponents (vista/CSS, integració amb l'API i tests).