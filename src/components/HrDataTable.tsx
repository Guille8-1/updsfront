import DataTable from 'datatables.net-react'
import DT from 'datatables.net-dt'
import 'datatables.net-dt/css/dataTables.dataTables.min.css'

// DataTable.use registers the DataTables library (not a React hook)
// eslint-disable-next-line react-hooks/rules-of-hooks
DataTable.use(DT)

export interface DataTableColumn {
  title: string
  data: string
}

interface HrDataTableProps {
  data: Record<string, unknown>[]
  columns: DataTableColumn[]
  emptyMessage?: string
  itemLabel?: string
}

export function HrDataTable({
  data,
  columns,
  emptyMessage = 'No hay registros todavía.',
  itemLabel = 'registros',
}: HrDataTableProps) {
  return (
    <div className="overflow-x-auto p-4">
      <DataTable
        data={data}
        columns={columns}
        className="display w-full text-sm"
        options={{
          language: {
            search: 'Buscar:',
            lengthMenu: 'Mostrar _MENU_ registros',
            info: `Mostrando _START_ a _END_ de _TOTAL_ ${itemLabel}`,
            infoEmpty: `Mostrando 0 ${itemLabel}`,
            emptyTable: emptyMessage,
            zeroRecords: 'No se encontraron coincidencias.',
            paginate: {
              previous: 'Anterior',
              next: 'Siguiente',
            },
          },
        }}
      />
    </div>
  )
}
