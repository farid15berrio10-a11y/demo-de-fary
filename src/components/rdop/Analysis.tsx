import { DataTable, Panel } from "./Shared";
import { source } from "@/lib/rdop";

export function Opportunities() {
  return (
    <>
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Oportunidades al cierre de noviembre">
          <DataTable
            label="Oportunidades calculadas"
            headers={["Tipo", "Casos", "M COP"]}
            rows={[
              ["Exceso de inventario", 39, "2.323"],
              ["Órdenes abiertas por revisar", 15, "1.011"],
              ["Sin consumo en 6 meses", 15, 356],
              ["Riesgo de faltante A/B", 9, 42],
            ]}
          />
          <p className="mt-4 text-sm leading-relaxed">
            Un material puede aparecer en varias categorías. Los importes se solapan. Los 42 M COP
            estiman faltantes y excluyen el costo de paradas.
          </p>
        </Panel>
        <Panel title="Propuesta predictiva P2 · 1 dic 2026">
          <DataTable
            label="Propuestas de P2"
            headers={["Propuesta", "Materiales", "M COP"]}
            rows={[
              ["Considerar un pedido", 31, "1.708"],
              ["Revisar órdenes abiertas", 14, "1.029"],
              ["Evaluar reducción", 28, "1.956"],
            ]}
          />
          <p className="mt-4 rounded-lg bg-muted p-3 text-sm leading-relaxed">
            <strong>17 propuestas requieren aprobación técnica.</strong> Los 10 materiales nuevos
            carecen de historia para el pronóstico. Estas cifras son sugerencias del modelo.
          </p>
        </Panel>
      </div>
      <Panel title="Por qué cambian los importes">
        <div className="space-y-4 text-sm leading-relaxed">
          <p>
            <strong>2.122 frente a 2.323 M COP.</strong> La comparación de políticas conserva el
            objetivo P1 definido con datos hasta noviembre de 2025. El análisis de oportunidades
            recalcula el objetivo con los datos hasta noviembre de 2026. En las clases D y E se
            consideran los planes abiertos. La diferencia de 201 M COP refleja dos referencias
            distintas.
          </p>
          <p>
            <strong>15 órdenes frente a 14 materiales.</strong> Las oportunidades se cuentan por
            orden y se valoran al precio de compra. P2 agrupa la revisión por material, usa su
            propio objetivo y valora según el costo de catálogo.
          </p>
          <p>
            <strong>356 M COP sin consumo.</strong> Corresponden a materiales A, B y C con
            existencias al cierre y sin consumo de junio a noviembre de 2026. Parte de ese valor
            puede estar ya incluida en el excedente.
          </p>
          <div className="flex flex-wrap gap-4 text-xs text-primary underline underline-offset-4">
            <a href={source + "/analytics/opportunities.py"}>Cálculo de oportunidades</a>
            <a href={source + "/analytics/recommend.py"}>Criterios de las propuestas</a>
          </div>
        </div>
      </Panel>
      <Panel
        title="¿Qué ocurre si se retrasa la entrega?"
        action={
          <span className="rounded-md bg-accent px-2 py-1 text-xs font-medium text-accent-foreground">
            Escenario hipotético
          </span>
        }
      >
        <p className="mb-3 text-sm">
          Sello mecánico MAT-003 · Clase A. Cada celda muestra la demanda atendida y los kits
          faltantes durante la prueba.
        </p>
        <DataTable
          label="Escenarios hipotéticos para MAT-003"
          headers={["Supuesto", "P0 simulada", "P1", "P2"]}
          rows={[
            ["Sin retraso adicional", "86 % · 1", "100 % · 0", "100 % · 0"],
            ["60 días de retraso", "57 % · 3", "86 % · 1", "86 % · 1"],
            ["90 días de retraso y demanda doble", "43 % · 8", "57 % · 6", "57 % · 6"],
          ]}
        />
        <p className="mt-3 text-xs text-muted-foreground">
          El guion eligió este material por la diferencia entre P0 y P2 a 60 días. El ejemplo
          mantiene los parámetros de cada política y no representa el catálogo completo.
        </p>
      </Panel>
    </>
  );
}

export function Validation() {
  return (
    <>
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Pronóstico mensual · clases A, B y C">
          <DataTable
            label="Error de pronóstico"
            headers={["Indicador", "Media de 12 meses", "LightGBM"]}
            rows={[
              ["WAPE en unidades", "35,5 %", "35,3 %"],
              ["WAPE en COP", "159 %", "133 %"],
              ["Sesgo", "Sin dato", "−22 %"],
            ]}
          />
          <p className="mt-4 text-sm leading-relaxed">
            El WAPE divide la suma de errores absolutos por la demanda total. Cuanto menor, mejor.
            El error de LightGBM baja 0,2 puntos en unidades y 26 puntos en COP. El sesgo negativo
            indica subestimación.
          </p>
        </Panel>
        <Panel title="Importancia de variables · LightGBM">
          <div className="space-y-4">
            {Object.entries({
              "Cantidad instalada": 44,
              "Demanda media de 24 meses": 19,
              "Demanda media de 12 meses": 9,
              "Otras variables": 28,
            }).map(([name, value]) => (
              <div key={name}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{name}</span>
                  <strong>{value} %</strong>
                </div>
                <div className="h-2.5 rounded-sm bg-muted">
                  <div className="h-full rounded-sm bg-primary" style={{ width: value + "%" }} />
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>
      <Panel title="Cómo se compararon las políticas">
        <div className="grid gap-5 text-sm leading-relaxed lg:grid-cols-3">
          <p>
            <strong>P0 · Referencia</strong>
            <br />
            El motor reproduce la política histórica con los mismos saldos iniciales y la misma
            demanda. Al usar plazos de entrega típicos, el error relativo es 0,63 % en capital y
            1,81 % en servicio valorizado.
          </p>
          <p>
            <strong>P1 · Estadística</strong>
            <br />
            Selecciona un pronóstico por patrón de demanda y estima la demanda durante la entrega a
            partir de muestras históricas. La validación interna eligió un objetivo A/B del 99 %.
          </p>
          <p>
            <strong>P2 · Predictiva</strong>
            <br />
            Añade LightGBM como candidato y vuelve a planificar cada mes. El objetivo A/B elegido
            fue 97 %. El servicio alcanzado se mide por separado.
          </p>
        </div>
      </Panel>
      <Panel title="Validación temporal y sensibilidad">
        <div className="space-y-3 text-sm leading-relaxed">
          <p>
            <strong>Entrenamiento</strong> de diciembre de 2021 a noviembre de 2025, con validación
            interna durante los últimos 12 meses. La prueba abarcó de diciembre de 2025 a noviembre
            de 2026.
          </p>
          <p>
            <strong>¿Por qué aparecen 58,6 % y 35,5 %?</strong> La media de 12 meses obtuvo un WAPE
            de 58,6 % en unidades al pronosticar los 90 materiales desde noviembre de 2025. El 35,5
            % corresponde a las clases A, B y C con actualización mensual.
          </p>
          <p>
            <strong>Escenarios hipotéticos.</strong> Con una variación de ±20 % en los tiempos de
            entrega, la liberación media de P2 estuvo entre 319 y 321 M COP. Con 20 % más demanda,
            su servicio A/B bajó de 92,0 % a 88,6 %.
          </p>
        </div>
      </Panel>
    </>
  );
}
