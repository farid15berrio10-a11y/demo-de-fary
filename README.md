# PetroTwin · Inventarios RDOP

Abre **Inventarios RDOP** desde Inicio, Inventario y Bodega o Dashboard Ejecutivo. El módulo usa la [corrida pública del reto de bodegas](https://github.com/GreisonCastilla/estuario_hackaton_econova/releases/tag/results-20261211-220123-0a91f12) y el [informe en Word](public/Informe_RDOP.docx). Los datos del reto son 100 % sintéticos. El visor ACT enlaza los materiales del catálogo sin alterar los cálculos de RDOP.

## Modelos 3D

En Inicio, Explorador de Planta o Despiece y Cascada, elige un equipo en **Modelos 3D**. El visor requiere WebGL 2. La aplicación incluye Three.js y las geometrías de los modelos.

| Acceso directo | Equipo y simulación | Catálogo |
| --- | --- | --- |
| `/despiece?equipo=BS-2950` | Bomba original de 13 piezas | Inventario de planta |
| `/despiece?equipo=ACT-014` | Bomba de 10 piezas con alerta de rodamiento | MAT-014 · 114 días |
| `/despiece?equipo=ACT-012` | Motor de 6 piezas sin falla activa | MAT-012 · 163 días |

Los dos modelos ACT comparten la marcha y la velocidad simuladas del conjunto mientras alternas entre ellos en Despiece. Cada equipo tiene su propio historial local de reportes y evidencias. Los reportes originales de la BS-2950 conservan su clave de almacenamiento. Los enlaces al catálogo muestran el histórico sintético del material. El Excel vincula MAT-012, descrito como cartucho de bomba, al motor ACT-012. Esta asociación de inventario no demuestra compatibilidad mecánica.

Se adaptaron las geometrías, las fichas y los controles de [model-3d, versión a6a2ef3](https://github.com/farid15berrio10-a11y/model-3d/tree/a6a2ef3e6f47484f98fe02684ee536cacd8aba07) con su [licencia MIT](public/model-3d-LICENSE.txt). La ubicación en Planta A, la salud y las relaciones del conjunto son simuladas. Los precios enlazados son referencias del proyecto de origen.

## Vistas de inventario

| Vista | Contenido |
| --- | --- |
| `/rdop` | P0 observada, P0 simulada, P1 estadística y P2 predictiva. Alterna promedio y cierre frente a P0 simulada. |
| `/rdop?tab=materiales` | Catálogo de 100 materiales. Busca por código o descripción, filtra clases y exporta el histórico de 12 o 60 meses en COP. |
| `/rdop?tab=oportunidades` | Oportunidades al cierre, propuestas de P2 y ejemplo hipotético publicado para MAT-003. |
| `/rdop?tab=validacion` | Metodología, errores de pronóstico, variables y sensibilidad. |

### Datos y verificación

Los totales históricos siguen las [fórmulas RDOP](https://github.com/GreisonCastilla/estuario_hackaton_econova/blob/24ab6d584311b3b5d04ed42428a1ecb96d10ed39/analytics/kpis.py). Se pondera por costo en COP. Los 10 materiales sin histórico aparecen sin valores. Las simulaciones son resultados publicados de la corrida `20261211-220123-0a91f12`. La página funciona sin conectar el backend Rust ni entrenar modelos en el navegador.

El JSON ya está incluido. Para regenerarlo con Python 3.10 o posterior, usa el libro sintético original y el [guion de la misma versión](https://github.com/GreisonCastilla/estuario_hackaton_econova/blob/24ab6d584311b3b5d04ed42428a1ecb96d10ed39/docs/guion_demo.md).

```sh
python3 scripts/import_rdop.py /ruta/Hackathon_Datos_Reto_de_Bodegas.xlsx /ruta/estuario_hackaton_econova/docs/guion_demo.md
npm test
npm run build
```

El importador comprueba el SHA-256 de la publicación, valida el histórico y coteja los ocho indicadores del guion con la tabla del Word. Las oportunidades, el ejemplo hipotético y la validación se transcriben de esa versión en `src/components/rdop/Analysis.tsx`. Para incorporar otra corrida hay que revisar juntos el informe, los datos y esos textos.

## Lovable

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS
