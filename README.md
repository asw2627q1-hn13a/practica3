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
| Client web desplegat            | https://practica3-4lw9.onrender.com/ |

## Tecnologies

- [React](https://react.dev/) + [Vite](https://vite.dev/)
- [React Router](https://reactrouter.com/) (navegació entre pàgines)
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
npm run lint      # executa oxlint
npm test          # executa els tests una vegada (vegeu "Tests")
npm run test:watch  # executa els tests i els repeteix en desar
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
en desenvolupament) i ha d'acceptar la capçalera personalitzada `X-API-KEY` (el navegador fa una
petició prèvia `OPTIONS` abans de cada crida). Si no és així, el navegador bloquejarà les crides.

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

Cada usuari de `src/config/users.js` també té el seu `userId`: l'**id numèric** que aquest usuari té a la
mateixa base de dades del backend (ho necessiten `/hidden` i `/upvoted`, perquè les rutes de l'API són
`/users/{id}/...` i no admeten l'api-key). Ha de ser coherent amb la seva api-key.

> Les api-keys donen accés a l'API en nom de l'usuari. Les que hi ha al codi són només de
> proves: no hi posis la teva api-key personal ni les facis servir per a res més.

## Desplegament

El client està desplegat a Render com a *Static Site*: https://practica3-4lw9.onrender.com/

Per accedir al backend s'ha de seleccionar un dels usuaris del desplegable que hi ha a dalt a l'esquerra.

### Configuració a Render

| Paràmetre         | Valor                                              |
|-------------------|----------------------------------------------------|
| Repositori        | `asw2627q1-hn13a/practica3`                        |
| Branca            | `develop` (es desplega automàticament a cada push) |
| Root Directory    | *(buit: arrel del repositori)*                     |
| Build Command     | `npm install && npm run build`                     |
| Publish Directory | `dist`                                             |

> **Nota:** mentre duri el desenvolupament es desplega la branca `develop`. Quan s'acabi, es
> canviarà la configuració perquè es desplegui `main`.

### URL de l'API (`VITE_API_URL`)

Com que `.env` no es puja al repositori, a Render la variable es defineix a l'apartat
*Environment* del servei:

| Key            | Value                                        |
|----------------|----------------------------------------------|
| `VITE_API_URL` | `https://practica1-65h7.onrender.com/api/v1` |

Vite incrusta el valor al codi **en temps de build**: si es canvia, cal tornar a desplegar perquè
tingui efecte.

El backend ha de permetre peticions CORS des de l'origen del client desplegat
(`https://practica3-4lw9.onrender.com`), a més de `http://localhost:5173` per al desenvolupament.

### Redirecció de totes les rutes a `index.html`

L'aplicació és una SPA: les rutes (`/newest`, `/submissions/7`...) les resol React Router al
navegador i no existeixen com a fitxers a `dist/`. Perquè funcioni accedir directament a una ruta
interna o recarregar-la, a Render (*Redirects/Rewrites*) hi ha aquesta regla:

| Source | Destination   | Action  |
|--------|---------------|---------|
| `/*`   | `/index.html` | Rewrite |

Sense aquesta regla, Render retorna un 404 en recarregar qualsevol pàgina que no sigui `/`.

## Capa de servei de l'API (FE-02)

Tot l'accés al backend passa per `src/api/`. **Els components no fan mai `fetch` pel seu compte**:
importen les funcions d'aquest mòdul.

```js
import { submissions, comments, votes, ApiError } from '../api'

const items = await submissions.list({ list: 'newest' })   // GET /submissions?list=newest
await comments.reply(21, 'Thanks!')                         // POST /comments/21/replies
const { points } = await votes.voteSubmission(7)            // POST /submissions/7/votes
```

| Mòdul (`import { ... } from '../api'`) | Operacions |
|---|---|
| `submissions` | `list({list, q})`, `getById`, `create`, `update`, `remove` |
| `comments` | `list`, `getById`, `addToSubmission`, `reply`, `update`, `remove` |
| `users` | `getById`, `update`, `uploadImages`, `resetImage`, `listSubmissions`, `listComments`, `listThreads`, `listFavoriteSubmissions`, `listFavoriteComments`, `listHidden`, `listUpvotedSubmissions`, `listUpvotedComments` |
| `votes` | `voteSubmission`, `unvoteSubmission`, `voteComment`, `unvoteComment` |
| `favorites` | `favoriteSubmission`, `unfavoriteSubmission`, `favoriteComment`, `unfavoriteComment` |
| `hidden` | `hide`, `unhide` |

- **URL de l'API:** es llegeix de `VITE_API_URL` (vegeu *Configuració*). Canviar de local a producció
  no requereix tocar cap component.
- **Usuari actiu i api-key:** `setActiveApiKey(key)` guarda l'api-key de l'usuari actiu (a
  `localStorage`, així es manté en recarregar) i `getActiveApiKey()` la llegeix. El client l'envia
  automàticament a la capçalera `X-API-KEY` de totes les peticions. El selector d'usuari (FE-03)
  només ha de cridar `setActiveApiKey`; `onActiveApiKeyChange(callback)` permet refrescar la pàgina
  quan canvia.
- **Errors:** qualsevol fallada fa que la promesa es rebutgi amb un `ApiError`, sempre amb el mateix
  format: `status` (0 si no hi ha resposta), `code` (`unauthorized`, `forbidden`, `not_found`,
  `conflict`, `unprocessable_entity`, `network_error`...), `message` (text per mostrar a la
  interfície) i `details` (errors per camp d'un 422). En un 409 per url duplicada,
  `error.existingSubmissionId` és la submission que ja la tenia. `fieldErrorMessages(error)` converteix
  els errors per camp en una llista de textos.
- **Backend aturat:** si no hi ha resposta, l'error té `code: 'network_error'` i un missatge
  comprensible (*No es pot connectar amb el servidor...*). El component `ErrorMessage` el mostra, i
  `ErrorBoundary` evita la pàgina en blanc davant d'errors no controlats.

```jsx
const [error, setError] = useState(null)

useEffect(() => {
  submissions.list({ list: 'news' }).then(setItems).catch(setError)
}, [])

return <ErrorMessage error={error} />
```

## Tests

Els tests utilitzen [Vitest](https://vitest.dev/) (integrat amb Vite, no cal configurar res més
que `vite.config.js`) i [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
per als components. No fan cap petició real: `fetch` es substitueix per un mock, així que no
cal tenir el backend en marxa.

### Instal·lar les dependències de test (una sola vegada)

```bash
npm install --save-dev vitest jsdom @testing-library/react @testing-library/dom
```

| Paquet | Per a què serveix |
|---|---|
| `vitest` | executa els tests (`describe`, `it`, `expect`, `vi.fn`...) |
| `jsdom` | simula el navegador (`localStorage`, `FormData`, `document`) dins de Node |
| `@testing-library/react` | renderitza components i en consulta el resultat (`render`, `screen`) |
| `@testing-library/dom` | dependència requerida per l'anterior |

Aquesta ordre afegeix els paquets a `devDependencies` de `package.json` i actualitza
`package-lock.json`: cal fer commit d'aquests dos fitxers perquè tot l'equip tingui les mateixes
versions (després n'hi ha prou amb `npm install`).

### Executar els tests

```bash
npm test                          # tots els tests, una vegada (el que s'hauria d'executar a CI)
npm run test:watch                # mode interactiu: repeteix els tests en desar
npx vitest run client             # només els fitxers de test el camí dels quals conté "client"
```

Vitest executa **en paral·lel els fitxers de test** (cada fitxer en un procés/fil propi i aïllat),
i els tests d'un mateix fitxer en sèrie. Els tests no depenen de l'ordre ni comparteixen estat, i
funcionen igual a Windows, Linux i macOS: no fan servir rutes del sistema, no fan peticions reals
i només necessiten Node 20.19+ / 22.12+. Per executar-los un a un (per depurar):
`npx vitest run --no-file-parallelism`.

### Tests automàtics a GitHub (CI)

El workflow `.github/workflows/ci.yml` executa `npm ci`, `npm run lint`, `npm test` i
`npm run build` a cada pull request i a cada push a `develop` i `main`. El resultat surt a la PR
(check **CI / lint, tests and build**): no fusioneu una PR amb aquest check en vermell. Si falla,
clica **Details** per veure quin pas i quin test.

### Com estan organitzats

Tots els tests són a la carpeta `tests/`, que **reprodueix l'estructura de `src/`**
(`tests/api/` prova `src/api/`, `tests/components/` prova `src/components/`).

```
vite.config.js          # bloc `test`: entorn jsdom, patró de fitxers, àlies "@" -> src
tests/
├── helpers.js                    # utilitats compartides: mockFetch(...), jsonResponse(status, body)
├── api/
│   ├── client.test.js            # URL, capçalera X-API-KEY, cos JSON/multipart, errors, backend aturat
│   ├── errors.test.js            # format únic d'error (ApiError)
│   ├── activeUser.test.js        # api-key de l'usuari actiu
│   └── resources.test.js         # cada operació de l'API: mètode, ruta i cos
├── routes.test.js                # rutes de src/routes.js
├── features/
│   ├── profile/EditProfilePage.test.jsx  # edició del perfil (FE-21)
│   ├── votes/votes.test.jsx      # vots de submissions i comments (FE-16)
│   └── privateLists/privateLists.test.jsx  # hidden i upvoted (FE-20)
└── components/
    ├── ErrorMessage.test.jsx     # ErrorMessage i ErrorBoundary
    └── Layout.test.jsx           # barra superior, navegació, cercador i rutes (FE-04)
```

- Per provar un component o una pàgina que fa servir enllaços o rutes, renderitza'l dins d'un
  `MemoryRouter` (vegeu `Layout.test.jsx`).

- Els tests es diuen `<nom>.test.js` o `<nom>.test.jsx` i Vitest els detecta sol
  (`tests/**/*.test.{js,jsx}`). Per importar codi de l'aplicació, fes servir l'àlies `@`, que
  apunta a `src/` (`import { submissions } from '@/api'`).
- Per provar una funció que crida l'API, fes servir `mockFetch`:

```js
import { mockFetch, jsonResponse, callOf } from '../helpers.js'

it('llista les submissions newest', async () => {
  const fetchMock = mockFetch(jsonResponse(200, [{ id: 1 }]))
  const items = await submissions.list({ list: 'newest' })

  expect(items).toEqual([{ id: 1 }])
  expect(callOf(fetchMock)[0]).toContain('/submissions?list=newest')
})
```

- Cada història nova hauria d'afegir els seus tests (la tercera tasca de Taiga de cada història).

## Estructura del projecte

```
src/
├── main.jsx              # punt d'entrada (BrowserRouter)
├── App.jsx               # component arrel: totes les rutes (FE-04)
├── routes.js             # camins de les pàgines (paths) i enllaços de la barra superior
├── api/                  # capa de servei de l'API (FE-02)
│   ├── index.js              # punt d'entrada: el que importen els components
│   ├── core/                 # peces compartides
│   │   ├── client.js             # únic client HTTP (URL base, X-API-KEY, errors)
│   │   ├── activeUser.js         # api-key de l'usuari actiu
│   │   └── errors.js             # ApiError: format únic d'error
│   └── resources/            # un mòdul per recurs de l'API
│       ├── submissions.js
│       ├── comments.js
│       ├── users.js
│       ├── votes.js
│       ├── favorites.js
│       └── hidden.js
├── components/           # components compartits
│   ├── Layout.jsx            # marc comú: barra superior + pàgina actual (FE-04)
│   ├── Header.jsx            # barra taronja: logo, enllaços, cercador, zona d'usuari
│   ├── SearchBox.jsx         # cercador de la barra (obre /search?q=...)
│   ├── SubmissionHeader.jsx  # capçalera del detall d'una submission (FE-08)
│   ├── CommentTree.jsx       # arbre de comentaris d'una submission (FE-08)
│   ├── CommentNode.jsx       # un comentari i, recursivament, les seves respostes (FE-08)
│   ├── CommentItem.jsx       # un comment pla amb enllaços al comment pare i a la submission (FE-14, FE-19)
│   ├── HideButton.jsx        # botó amaga/mostra d'una submission (FE-18)
│   ├── FavoriteButton.jsx    # botó afegeix/treu de preferits d'una submission o comment (FE-17)
│   ├── ErrorMessage.jsx
│   └── ErrorBoundary.jsx
├── features/             # pàgines agrupades per funcionalitat
│   ├── privateLists/         # llistats privats hidden i upvoted (FE-20)
│   │   ├── HiddenPage.jsx        # /hidden
│   │   ├── UpvotedPage.jsx       # /upvoted
│   │   ├── usePrivateList.js     # càrrega del llistat de l'usuari actiu
│   │   ├── useIsHidden.js        # si l'usuari actiu ha amagat una submission (FE-18)
│   │   ├── ListState.jsx         # càrrega, error i buit
│   │   └── CommentRow.jsx        # fila d'un comment votat
│   ├── votes/                # vots de submissions i comments (FE-16)
│   │   ├── VotesProvider.jsx     # ids ja votats per l'usuari actiu
│   │   ├── votesContext.js       # context compartit
│   │   ├── useVote.js            # estat i acció de vot d'un element
│   │   └── VoteButton.jsx        # fletxa de vot (VoteButton) i error (VoteError)
│   ├── favorites/            # preferits de submissions i comments (FE-17)
│   │   ├── FavoritesPage.jsx     # /favorites
│   │   └── useFavorites.js       # favorits de l'usuari actiu (FE-17)
│   └── profile/              # perfil (FE-19) i edició del perfil (FE-21)
│       ├── EditProfilePage.jsx   # /users/:id/edit
│       └── imageValidation.js    # tipus i mida permesos de l'avatar i el banner
├── pages/                # una pàgina per ruta
│   ├── SubmissionDetailPage.jsx # submission amb el seu arbre de comments (FE-08)
│   ├── CommentPage.jsx       # un comentari amb el seu subarbre de respostes (FE-13)
│   ├── ThreadsPage.jsx       # fils de l'usuari actiu (FE-15)
│   ├── CommentsPage.jsx      # llista de comentaris recents (FE-14)
│   ├── PlaceholderPage.jsx   # pàgina provisional de les rutes encara no fetes
│   └── NotFoundPage.jsx
└── styles/               # tots els fitxers CSS
    ├── index.css             # estils globals i colors de HN (variables --hn-*)
    ├── Layout.css            # barra superior i disseny responsive
    ├── SubmissionDetail.css  # detall de submission i arbre de comentaris (FE-08)
    ├── CommentPage.css       # pàgina d'un comentari (FE-13)
    ├── ThreadsPage.css       # llista de fils (FE-15)
    ├── EditProfile.css       # pàgina d'edició del perfil (FE-21)
    ├── PrivateLists.css      # pàgines hidden i upvoted (FE-20)
    ├── Votes.css             # fletxa de vot (FE-16)
    ├── HideButton.css        # botó amaga/mostra (FE-18)
    ├── FavoriteButton.css    # botó afegeix/treu de preferits (FE-17)
    └── ErrorMessage.css
tests/                    # tests, amb la mateixa estructura que src/ (vegeu "Tests")
├── helpers.js
├── api/
├── components/
└── pages/
```

Convencions: cada component nou va a `src/components/` (o a `src/pages/` si és una pàgina),
el seu CSS a `src/styles/` i el seu test a `tests/components/`.

## Editar i esborrar la pròpia submission (FE-10)

A la pàgina d'una submission, el seu autor veu **edita | esborra**. "edita" obre
`/submissions/:id/edit` (`src/pages/EditSubmissionPage.jsx`), amb el mateix formulari que `/submit`
(`SubmissionForm`) omplert amb el títol, la url i el text; "desa" envia els canvis i torna a la
submission. "esborra" demana confirmació (també s'esborren els comentaris) i porta a `/newest`.

Per saber si l'usuari actiu és l'autor, `useIsActiveUser` (`src/utils/useIsActiveUser.js`) compara
l'id de l'autor amb l'`userId` de l'usuari triat al selector (`src/config/users.js`, el mateix que fa
servir FE-20), sense cap petició a l'API. Si no ho és, no es mostren les accions i la pàgina d'edició
diu que només pots editar les teves submissions.

## Layout i navegació (FE-04)

Totes les pàgines es mostren dins de `Layout`: la barra taronja de Hacker News (logo, *new |
threads | comments | ask | submit*, cercador i, a la dreta, la zona d'usuari) i, a sota, la pàgina
de la ruta actual. L'enllaç de la pàgina actual surt en blanc.

| Ruta | Pàgina | Història |
|---|---|---|
| `/`, `/news`, `/newest`, `/ask` | llistats | FE-06, FE-17, FE-18 |
| `/search?q=` | cerca | FE-07 |
| `/submissions/:id` | submission + comments | FE-08, FE-17, FE-18 |
| `/submit` | crear submission | FE-09 |
| `/submissions/:id/edit` | editar submission | FE-10 |
| `/comments/:id` | comment + subarbre | FE-13 |
| `/comments` | comments recents | FE-14 |
| `/threads` | threads de l'usuari actiu | FE-15 |
| `/favorites` | favorits | FE-17 |
| `/users/:id` | perfil | FE-19 |
| `/hidden`, `/upvoted` | contingut hidden / upvoted | FE-20, FE-18 |
| `/users/:id/edit` | editar perfil | FE-21 |

**Per fer una pàgina nova:** crea-la a `src/pages/` i, a `App.jsx`, canvia el `<PlaceholderPage>`
de la seva ruta pel component. Per enllaçar-hi, fes servir `Link` de React Router amb els camins
de `src/routes.js` (no escriguis les URL a mà):

```jsx
import { Link } from 'react-router'
import { paths } from '../routes.js'

<Link to={paths.submission(item.id)}>{item.title}</Link>
```

- **Responsive:** a l'escriptori la pàgina ocupa el 85% de l'amplada (com HN); en pantalles de
  750px o menys ocupa tota l'amplada, la barra es divideix en files (logo, enllaços, cercador) i el
  text és una mica més gran. Fes servir les variables `--hn-*` d'`index.css` per als colors.
- **Selector d'usuari (FE-03):** `Layout` accepta la prop `userArea`, que es mostra a la dreta de la
  barra: `<Layout userArea={<UserSelector />} />` a `App.jsx`.
- **Errors:** cada pàgina té el seu `ErrorBoundary`, així un error en una pàgina no amaga la barra.
- **Desplegament (FE-05):** com que les rutes són URL reals (`/newest`, `/submissions/7`...), el
  servidor estàtic ha de servir `index.html` per a qualsevol ruta (vegeu *Desplegament*). Si no,
  recarregar una pàgina que no sigui `/` dona 404.

## Comentaris i respostes (FE-11)

A la pàgina d'una submission (`/submissions/:id`) hi ha un formulari per **afegir un comentari** i,
a cada comentari de l'arbre, un botó **respon** que obre un formulari de resposta a sota (també a
les respostes, a qualsevol profunditat). Tots dos fan servir `CommentForm`
(`src/components/CommentForm.jsx`), que no envia textos en blanc, desactiva el botó mentre envia i,
si l'API falla, mostra l'error i conserva el text. Després d'enviar, la pàgina torna a carregar la
submission perquè l'arbre i el nombre de comentaris siguin els de l'API. `CommentForm` també
serveix per editar un comentari (FE-12).

## Editar i esborrar el propi comentari (FE-12)

A l'arbre de comentaris, l'autor d'un comentari hi veu **respon | edita | esborra** (`CommentNode`).
"edita" canvia el text per un `CommentForm` omplert amb el text actual; "desa" envia
`PUT /comments/{id}` i "cancel·la" torna al text. "esborra" demana confirmació (també s'esborren les
respostes) i envia `DELETE /comments/{id}`. Després de desar o esborrar, la pàgina torna a carregar
la submission. L'autor es comprova com a FE-10, amb `useIsActiveUser` i l'`userId` del selector:
la resta d'usuaris només hi veuen "respon".

## Comentari amb el seu subarbre (FE-13)

`/comments/:id` (`src/pages/CommentPage.jsx`) carrega `GET /comments/{id}` amb `useApiData` i mostra
el comentari i totes les respostes amb `CommentNode`, l'arbre compartit de FE-08. A sobre hi ha
l'enllaç a la submission i, si és una resposta, l'enllaç `pare` al comentari pare. A cada comentari
es pot **respondre** (FE-11), **editar** si l'usuari actiu n'és l'autor (FE-12) i **afegir o treure
de preferits** (FE-17), com a la pàgina de la submission; esborrar només es fa des d'allà. Després de
respondre o editar, el subarbre es torna a carregar sense passar per "Carregant…" (`reload()` de
`useApiData`); si aquesta recàrrega falla, l'arbre es manté i l'error surt a sobre amb "Torna-ho a
provar". Un comentari que no existeix (404) mostra "Aquest comentari no existeix." sense botó.

## Votar i desvotar (FE-16)

Les submissions i els comments d'**altres usuaris** tenen una fletxa de vot (▲); els propis no.
Un clic **vota** (`POST .../votes`) i, si ja estava votat, **desvota** (`DELETE .../votes`). Els punts
canvien a l'instant (+1 / -1) i després es queden amb els que respon l'API; si l'API rebutja el vot
(per exemple, un segon vot amb 409), es torna a l'estat anterior i es mostra el missatge sota l'element.
Els comments mostren ara també els seus punts.

- **Qui ho fa:** `useVote(kind, item)` (`src/features/votes/useVote.js`) dona l'estat i l'acció d'un
  element; `VoteButton` i `VoteError` el dibuixen. Fan servir la fletxa `SubmissionItem` (llistats,
  perfil i `/upvoted`), `SubmissionHeader`, els resultats de la cerca, `CommentNode`, `CommentItem` i `CommentRow`.
- **Elements ja votats:** l'API no els marca als llistats, així que `VotesProvider` (a `App.jsx`) carrega
  `GET /users/{id}/upvoted/submissions` i `/upvoted/comments` de l'usuari actiu (el `userId` surt de
  `src/config/users.js`). Només ho fa quan hi ha alguna fletxa a la pantalla, es manté en canviar de pàgina i
  es torna a carregar en canviar d'usuari al selector o en recarregar.
- Sense usuari conegut al selector no es mostra cap fletxa.
- **Doble clic:** `useVote` ignora un segon clic mentre n'hi ha una petició en curs (un `useRef` que
  s'activa de manera síncrona), així que només surt un `POST`/`DELETE` i els punts pugen un sol cop.
- **Desvotar a `/upvoted`:** `useVote` accepta `onChange(voted)`, que es crida quan l'API accepta el vot o el
  desvot; `UpvotedPage` el fa servir (via `SubmissionList` / `CommentRow`) per treure la fila amb `remove()`.
- **Canvi d'usuari:** l'estat local de la fletxa (punts provisionals, `pending` i `error`) pertany a
  l'usuari que ha fet el clic; en canviar d'usuari es descarta i la resposta d'una petició anterior s'ignora.
- **Sense punts:** si l'API no envia `points`, no es mostra cap text de punts (mai "undefined punts").
- **Pàgines amb comments:** `/comments` (`CommentItem`), `/threads` i `/comments/:id` (`CommentNode`) tenen
  la fletxa i els punts dels comments d'altres usuaris, igual que la pàgina de la submission.

## Fils de l'usuari (FE-15)

`/threads` (`src/pages/ThreadsPage.jsx`) carrega `GET /users/{id}/threads` per a l'usuari actiu.
Mostra cada comentari amb les respostes rebudes, i enllaça a la submission o al comentari pare.

## Comentaris recents (FE-14)

`/comments` (`src/pages/CommentsPage.jsx`) mostra els comentaris recents en l'ordre de l'API
(més recent primer), amb `CommentItem`. Cada comentari enllaça a la seva pàgina, a la submission
i al seu pare (`pare`); en un comentari directe, el pare enllaça a la submission. `CommentItem`
també es reutilitza a l'activitat del perfil (FE-19).

## Editar el perfil (FE-21)

`/users/:id/edit` (`src/features/profile/EditProfilePage.jsx`) permet a l'usuari actiu editar el seu
perfil: `about` i `email` (`PUT /users/{id}`), un avatar i/o un banner nous (`PUT /users/{id}/images`,
multipart) i restablir cada imatge a la per defecte (`DELETE /users/{id}/images/{kind}`, amb
confirmació). El botó `desa` envia about i email i, si s'ha triat algun fitxer, les imatges.

- Les imatges es validen al client abans d'enviar-les (PNG, JPEG, GIF o WebP, màxim 5 MB;
  `imageValidation.js`). Els errors 422 de l'API es mostren al formulari sense perdre el que s'ha escrit.
- Només es pot editar el perfil propi: com a FE-19, es considera propi quan l'API envia l'`email`.
  Si no, la pàgina ho indica i no mostra el formulari (no s'envia cap petició d'edició).
- Si es canvia d'usuari amb el selector, la pàgina torna a carregar el perfil.

## Perfil d'usuari (FE-19)

`/users/:id` (`src/pages/ProfilePage.jsx`) mostra el perfil com la web de Rails: banner, avatar,
`usuari`, `creat`, `karma` i `sobre mi`. A sota hi ha l'activitat de l'usuari
(`src/components/UserActivity.jsx`) en quatre pestanyes: submissions, comentaris, submissions
preferides i comentaris preferits. La pestanya oberta va a la URL (`/users/2?activity=comments`),
així es pot enllaçar i el botó enrere funciona. Les submissions es mostren amb `SubmissionList`
(FE-06) i els comentaris amb `CommentItem`.

L'API només envia l'`email` a l'usuari mateix: si hi és, és el perfil de l'usuari actiu i la pàgina
mostra també el correu i els enllaços `edita el perfil` (FE-21), `amagades` i `votades` (FE-20). Si es
tria un altre usuari al selector, el perfil es torna a carregar.

Per carregar dades amb estat de càrrega, error i reintent hi ha `useApiData`
(`src/utils/useApiData.js`), que cancel·la la petició anterior quan canvien les dependències.

## Contingut hidden i upvoted (FE-20)

`/hidden` (`src/features/privateLists/HiddenPage.jsx`) mostra les submissions que l'usuari actiu ha
amagat (`GET /users/{id}/hidden`). `/upvoted` (`UpvotedPage.jsx`) mostra les submissions i els comments
que ha votat (`GET /users/{id}/upvoted/submissions` i `/upvoted/comments`), en dues seccions que
carreguen i reintenten per separat.

- Són llistats **privats**: l'API respon 403 si l'`{id}` no és el de l'usuari de l'api-key, i el
  client mostra aquest error. L'`{id}` és el `userId` de l'usuari triat a `src/config/users.js`.
- Si es canvia d'usuari amb el selector, els llistats es tornen a carregar.
- A `/upvoted` només es llisten: les fletxes de vot de FE-16 ja hi surten (desvotar), però l'element no
  desapareix del llistat fins que es recarrega. A `/hidden`, el botó **mostra** torna a mostrar una
  submission (FE-18). Els enllaços cap a aquestes pàgines surten del perfil (FE-19).

## Amagar i mostrar submissions (FE-18)

Cada submission té un botó **amaga** (o **mostra**, si ja la tens amagada). El component és
`HideButton` (`src/components/HideButton.jsx`) i apareix als llistats, al detall
(`/submissions/:id`) i a `/hidden`.

- **Llistats** (`/`, `/news`, `/newest`, `/ask`): en amagar una submission, desapareix de la llista
  sense tornar a carregar-la. Aquests llistats només ofereixen **amaga**, perquè l'API ja no retorna
  les submissions amagades.
- **`/hidden`:** cada fila té **mostra**, que torna a mostrar la submission i la treu d'aquesta llista.
- **Detall:** l'API no diu si una submission està amagada (l'objecte `Submission` no té aquest camp).
  Per això `useIsHidden` (`src/features/privateLists/useIsHidden.js`) llegeix `GET /users/{id}/hidden`
  i mira si la submission hi és. Si l'api-key no és la de cap usuari de `src/config/users.js`, o si
  la llista no es pot llegir, el botó no es mostra i la submission es veu igual.
- Si l'API respon 409 en amagar (la submission ja estava amagada), el client ho tracta com a èxit.

## Favorits de submissions i comments (FE-17)

Cada submission i cada comment tenen un botó **afegeix a preferits** (o **treu de preferits**, si ja
és favorit). El component és `FavoriteButton` (`src/components/FavoriteButton.jsx`) i apareix:

- **Llistats** (`/`, `/news`, `/newest`, `/ask`): a cada fila, al costat de **amaga**.
- **Detall** (`/submissions/:id`): a la capçalera de la submission i a cada comment de l'arbre,
  també a les respostes.
- **`/favorites`:** cada element té **treu de preferits**. En treure'l, desapareix de la llista
  sense tornar a carregar-la.

No apareix als resultats de cerca (`/search`).

- **Estat inicial:** l'API no diu si un element és favorit (ni `Submission` ni `Comment` tenen aquest
  camp). Per això `useFavorites` (`src/features/favorites/useFavorites.js`) llegeix una vegada per
  pàgina la llista de favorits de l'usuari actiu (`GET /users/{id}/favorites/submissions` o
  `/comments`) i mira si l'element hi és. La llista es torna a llegir quan canvia l'usuari al selector.
- Si l'api-key no és la de cap usuari de `src/config/users.js`, o si la llista no es pot llegir, el
  botó no es mostra i l'element es veu igual.
- Si l'API respon 409 en marcar (ja era favorit), el client ho tracta com a èxit.
- Si l'API respon 404 en desmarcar, el client ho tracta també com a èxit: vol dir que l'element no
  era als favorits. L'API fa servir el 404 en els dos casos (no era favorit, o l'element no existeix).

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
- Branques: `feature/*` o `hotfix/*` cap a `develop`, i només `develop` cap a `main` (ho comprova el
  workflow `branch-flow.yml`). La CI (`ci.yml`) ha d'estar en verd abans de fusionar.
- Commits petits i freqüents.
- Cada història té a Taiga les tasques corresponents (vista/CSS, integració amb l'API i tests).